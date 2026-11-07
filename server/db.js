import mysql from 'mysql2/promise'
import dotenv from 'dotenv'

dotenv.config()

export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'bd_biocheck_web_sanjines',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true,
  namedPlaceholders: true,
})

export async function testConnection() {
  try {
    const [rows] = await pool.query('SELECT 1 AS check_status')
    return {
      ok: true,
      database: process.env.DB_NAME || 'bd_biocheck_web_sanjines',
      status: rows[0]?.check_status === 1 ? 'CONECTADO' : 'ERROR',
    }
  } catch (error) {
    return {
      ok: false,
      database: process.env.DB_NAME || 'bd_biocheck_web_sanjines',
      error: error.message,
    }
  }
}
