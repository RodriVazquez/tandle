import "dotenv/config";

const useTestDatabase = process.env.NODE_ENV === "test";

export default {
  client: "pg",
  connection: useTestDatabase ? process.env.DATABASE_URL_TEST : process.env.DATABASE_URL,
  pool: {
    min: 0,
    max: 5,
  },
  migrations: {
    directory: "./db/migrations",
    tableName: "knex_migrations",
  },
  seeds: {
    directory: "./db/seeds",
  },
};
