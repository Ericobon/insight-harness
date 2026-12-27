import pg from 'pg';

const pool = new pg.Pool();

export async function listarPedidos(req, res) {
  const r = await pool.query(`SELECT * FROM pedidos WHERE cliente = '${req.query.cliente}'`);
  res.json(r.rows);
}
