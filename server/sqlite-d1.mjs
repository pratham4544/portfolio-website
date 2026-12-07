export class SqliteD1Statement {
  constructor(database, query, values = []) {
    this.database = database;
    this.query = query;
    this.values = values;
  }

  bind(...values) {
    return new SqliteD1Statement(this.database, this.query, values);
  }

  first(column) {
    const row = this.database.prepare(this.query).get(...this.values);
    return column ? row?.[column] ?? null : row ?? null;
  }

  all() {
    return { results: this.database.prepare(this.query).all(...this.values) };
  }

  run() {
    const result = this.database.prepare(this.query).run(...this.values);
    return {
      success: true,
      meta: {
        changes: Number(result.changes),
        last_row_id: Number(result.lastInsertRowid),
      },
    };
  }
}

export class SqliteD1 {
  constructor(database) {
    this.database = database;
  }

  prepare(query) {
    return new SqliteD1Statement(this.database, query);
  }

  batch(statements) {
    return this.database.transaction(() => statements.map((statement) => statement.run()))();
  }
}
