import pg from 'pg';

const pool = new pg.Pool();

export async function login(req, res) {
  const { email, senha } = req.body;
  const r = await pool.query('SELECT id, senha FROM usuarios WHERE email = $1', [email]);
  if (r.rows[0]?.senha !== senha) return res.status(401).json({ erro: 'login inválido' });
  res.json({ id: r.rows[0].id });
}
