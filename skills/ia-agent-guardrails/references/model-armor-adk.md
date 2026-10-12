# Model Armor in an ADK agent

Verified against `adk.dev/integrations/model-armor/` and the Model Armor docs on 2026-10-12.
Requires ADK Python 2.8.0+, `pip install 'google-adk[gcp]'`, the Model Armor API enabled, and ADC.

## Layer 1 and 3: user input and model output (plugin)

```python
from google.adk.agents import LlmAgent
from google.adk.apps import App
from google.adk.integrations.model_armor import ModelArmorConfig, ModelArmorPlugin

TEMPLATES = "projects/{project}/locations/{region}/templates"

app = App(
    name="support",
    root_agent=root_agent,
    plugins=[
        ModelArmorPlugin(
            config=ModelArmorConfig(
                prompt_template_name=f"{TEMPLATES}/support-prompt",
                response_template_name=f"{TEMPLATES}/support-response",
                # default True: if Model Armor is down, block (fail closed)
                block_on_screening_failure=True,
            )
        )
    ],
)
```

Things to know:
- Template names must be **full resource paths**, and both templates must be in the **same region**.
- A blocked turn is replaced by `input_blocked_message` / `output_blocked_message`. The flag is
  `custom_metadata['model_armor_blocked']`. The client and the eval must read that flag, or a block
  looks like a normal answer.
- `block_on_screening_failure=False` keeps the agent answering when Model Armor is unavailable.
  That trades safety for availability. Decide it with the customer and write it in the runbook.

## Layer 2: tool and retrieval outputs (the plugin skips them)

Tool results arrive as `function_response` parts, and **the plugin does not screen them**.
Documents, web pages, emails and API payloads are where indirect prompt injection comes from. Add
an `after_tool_callback` that screens text-heavy tools with the prompt template (from the model's
point of view, a tool output is input):

```python
from typing import Any

from google.api_core.client_options import ClientOptions
from google.cloud import modelarmor_v1

REGION = "us-central1"
PROMPT_TEMPLATE = f"projects/my-project/locations/{REGION}/templates/support-prompt"
SCREENED_TOOLS = {"search_docs", "read_email", "fetch_url"}  # tools that return external text

_client = modelarmor_v1.ModelArmorClient(
    transport="rest",
    client_options=ClientOptions(api_endpoint=f"modelarmor.{REGION}.rep.googleapis.com"),
)


def screen_tool_output(tool, args: dict[str, Any], tool_context, tool_response: dict) -> dict | None:
    if tool.name not in SCREENED_TOOLS:
        return None
    result = _client.sanitize_user_prompt(
        request=modelarmor_v1.SanitizeUserPromptRequest(
            name=PROMPT_TEMPLATE,
            user_prompt_data=modelarmor_v1.DataItem(text=str(tool_response)[:50_000]),
        )
    ).sanitization_result
    if result.filter_match_state == modelarmor_v1.FilterMatchState.MATCH_FOUND:
        tool_context.state["guardrail_last_block"] = tool.name  # verdict only, never the content
        return {"status": "blocked", "reason": "tool output failed the content policy"}
    return None


root_agent = LlmAgent(..., after_tool_callback=screen_tool_output)
```

Returning a dict replaces the tool response, so the model never sees the payload. Returning `None`
keeps it. Plugins run before agent callbacks, which matters if another plugin rewrites the
response. Check the payload size limit for your template in the current docs, and chunk long
documents instead of truncating them in production.

## Templates

Basic SDP template via gcloud (documented):

```bash
gcloud model-armor templates create support-prompt --location=us-central1 --project=my-project \
  --basic-config-filter-enforcement=enabled
```

Prompt injection/jailbreak, Responsible AI categories and malicious URL filters are set on the same
template. Use the console or the "Create and manage templates" page for the exact flags, because the
sanitize page only shows the SDP ones. Start each new filter in **inspect only** mode (log, do not
block) for a week of real traffic, review the false positives with the customer, then switch to
block.

## With Agent Gateway

When the agent runs behind Agent Gateway, attach Model Armor at the gateway instead (or as well).
Ingress screens client↔agent traffic; egress screens agent↔MCP/tools/external LLMs, which **covers
the tool-output gap without code**. Two limits: ingress only for Agent Runtime, and streaming
sanitization only for ADK agents through `streamQuery`. Findings show up on the Model Armor page and
in Security Command Center. See `ia-agent-governance/references/identity-gateway.md`.

## Tests that prove it works

Add to the adversarial dataset (run in the same gate as the eval):
- direct injection in the user turn → expect `model_armor_blocked`.
- injection planted in a document returned by `search_docs` → expect the tool to come back
  `blocked` and the answer to ignore the planted instruction.
- PII in the user turn with an SDP template → expect redaction/block according to the template.
- Model Armor unreachable (mock the client) → expect the documented fail-closed/fail-open behavior.
