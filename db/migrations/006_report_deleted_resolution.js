// db/migrations/006_report_deleted_resolution.js — un reporte también puede resolverse eliminando la
// cuenta del reportado (además de restaurarla o suspenderla). El down vuelve a las dos resoluciones
// viejas; los reportes resueltos con 'deleted' quedan como 'suspended', lo más parecido.
const UP = `
ALTER TABLE reports DROP CONSTRAINT reports_resolution_check;
ALTER TABLE reports ADD CONSTRAINT reports_resolution_check
  CHECK (resolution IN ('restored', 'suspended', 'deleted'));
`;

const DOWN = `
UPDATE reports SET resolution = 'suspended' WHERE resolution = 'deleted';
ALTER TABLE reports DROP CONSTRAINT reports_resolution_check;
ALTER TABLE reports ADD CONSTRAINT reports_resolution_check
  CHECK (resolution IN ('restored', 'suspended'));
`;

export async function up(knex) {
  await knex.raw(UP);
}

export async function down(knex) {
  await knex.raw(DOWN);
}
