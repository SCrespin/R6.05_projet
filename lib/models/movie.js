'use strict';

const Joi = require('joi');
const { Model } = require('@hapipal/schwifty');

module.exports = class Movie extends Model {

    static get tableName() {

        return 'movie';
    }

    static get joiSchema() {

        return Joi.object({
            id: Joi.number().integer().greater(0),
            title: Joi.string().required().min(1).example('Inception').description('Title of the movie'),
            description: Joi.string().required().example('A thief who steals corporate secrets...').description('Description of the movie'),
            releaseDate: Joi.date().required().example('2010-07-16').description('Release date of the movie'),
            director: Joi.string().required().example('Christopher Nolan').description('Director of the movie'),
            createdAt: Joi.date(),
            updatedAt: Joi.date()
        });
    }

    $beforeInsert(queryContext) {

        this.updatedAt = new Date();
        this.createdAt = this.updatedAt;
    }

    $beforeUpdate(opt, queryContext) {

        this.updatedAt = new Date();
    }

    static get relationMappings() {

        const User = require('./user');

        return {
            favoritedBy: {
                relation: Model.ManyToManyRelation,
                modelClass: User,
                join: {
                    from: 'movie.id',
                    through: {
                        from: 'favorite.movie_id',
                        to: 'favorite.user_id'
                    },
                    to: 'user.id'
                }
            }
        };
    }
};
