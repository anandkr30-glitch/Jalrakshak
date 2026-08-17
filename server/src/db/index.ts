import initSqlJs, { Database as SqlJsDatabase, Statement } from 'sql.js';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || 'jalrakshak.db');
let rawDb: SqlJsDatabase | null = null;

export async function initDatabaseAsync(): Promise<SqlJsDatabase> {
    const SQL = await initSqlJs();
    if (fs.existsSync(dbPath)) {
        const fileBuffer = fs.readFileSync(dbPath);
        rawDb = new SQL.Database(fileBuffer);
    } else {
        rawDb = new SQL.Database();
    }

    const possiblePaths = [
        path.resolve(__dirname, 'schema.sql'),
        path.resolve(__dirname, '../../src/db/schema.sql'),
        path.resolve(process.cwd(), 'src/db/schema.sql'),
        path.resolve(process.cwd(), 'server/src/db/schema.sql'),
        path.resolve(process.cwd(), 'db/schema.sql')
    ];

    let schemaSql = '';
    for (const p of possiblePaths) {
        if (fs.existsSync(p)) {
            schemaSql = fs.readFileSync(p, 'utf-8');
            console.log(`[Database] Loaded schema.sql from: ${p}`);
            break;
        }
    }

    if (schemaSql) {
        rawDb.exec(schemaSql);
        saveDatabase();
    } else {
        console.warn('[Database Warning] Could not locate schema.sql file across search paths');
    }

    console.log(`[Database] Initialized Wasm SQLite database at: ${dbPath}`);
    return rawDb;
}

export function saveDatabase() {
    if (rawDb) {
        const data = rawDb.export();
        const buffer = Buffer.from(data);
        fs.writeFileSync(dbPath, buffer);
    }
}

function normalizeParams(params: any[]): any[] {
    if (params.length === 1 && typeof params[0] === 'object' && params[0] !== null && !Array.isArray(params[0])) {
        return params[0];
    }
    return params;
}

export const db = {
    exec(sql: string) {
        if (!rawDb) throw new Error('Database not initialized');
        rawDb.exec(sql);
        saveDatabase();
    },

    prepare(sql: string) {
        return {
            all(...params: any[]): any[] {
                if (!rawDb) throw new Error('Database not initialized');
                const stmt = rawDb.prepare(sql);
                const p = normalizeParams(params);
                if (Array.isArray(p)) stmt.bind(p);
                else stmt.bind(p);

                const results: any[] = [];
                while (stmt.step()) {
                    results.push(stmt.getAsObject());
                }
                stmt.free();
                return results;
            },

            get(...params: any[]): any | undefined {
                if (!rawDb) throw new Error('Database not initialized');
                const stmt = rawDb.prepare(sql);
                const p = normalizeParams(params);
                if (Array.isArray(p)) stmt.bind(p);
                else stmt.bind(p);

                let result: any = undefined;
                if (stmt.step()) {
                    result = stmt.getAsObject();
                }
                stmt.free();
                return result;
            },

            run(...params: any[]) {
                if (!rawDb) throw new Error('Database not initialized');
                const stmt = rawDb.prepare(sql);
                const p = normalizeParams(params);
                if (Array.isArray(p)) stmt.bind(p);
                else stmt.bind(p);

                stmt.step();
                stmt.free();
                saveDatabase();
            }
        };
    }
};

export default db;
