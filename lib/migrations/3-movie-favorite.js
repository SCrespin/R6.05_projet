'use strict';

module.exports = {

    async up(knex) {

        await knex.schema.createTable('movie', (table) => {
            table.increments('id').primary();
            table.string('title').notNull();
            table.text('description').notNull();
            table.date('releaseDate').notNull();
            table.string('director').notNull();
            table.dateTime('createdAt').notNull().defaultTo(knex.fn.now());
            table.dateTime('updatedAt').notNull().defaultTo(knex.fn.now());
        });

        await knex.schema.createTable('favorite', (table) => {
            table.integer('user_id').unsigned().notNull().references('id').inTable('user').onDelete('CASCADE');
            table.integer('movie_id').unsigned().notNull().references('id').inTable('movie').onDelete('CASCADE');
            table.primary(['user_id', 'movie_id']);
        });
    },

    async down(knex) {

        await knex.schema.dropTableIfExists('favorite');
        await knex.schema.dropTableIfExists('movie');
    }
};
