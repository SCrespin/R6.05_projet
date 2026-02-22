'use strict';

const { Service } = require('@hapipal/schmervice');
const Boom = require('@hapi/boom');

module.exports = class MovieService extends Service {

    async create(movie) {

        const { Movie, User } = this.server.models();
        const { mailService } = this.server.services();

        const newMovie = await Movie.query().insertAndFetch(movie);

        // Notify all users
        const users = await User.query();
        if (mailService) {
            for (const user of users) {
                mailService.sendNewMovie(user, newMovie).catch(console.error);
            }
        }

        return newMovie;
    }

    async update(id, movie) {

        const { Movie, User } = this.server.models();
        const { mailService } = this.server.services();

        const updatedMovie = await Movie.query().patchAndFetchById(id, movie);

        // Notify users who favorited this movie
        const users = await User.query()
            .joinRelated('favorites')
            .where('favorite.movie_id', id);

        if (mailService) {
            for (const user of users) {
                mailService.sendMovieUpdated(user, updatedMovie).catch(console.error);
            }
        }

        return updatedMovie;
    }

    delete(id) {

        const { Movie } = this.server.models();

        return Movie.query().deleteById(id);
    }

    findAll() {

        const { Movie } = this.server.models();

        return Movie.query();
    }

    async addFavorite(userId, movieId) {

        const { User, Movie } = this.server.models();

        // Check if movie exists
        const movie = await Movie.query().findById(movieId);
        if (!movie) {
            throw Boom.notFound('Movie not found');
        }

        // Check if already favorite
        const existing = await User.relatedQuery('favorites').for(userId).where('movie_id', movieId).first();
        if (existing) {
            throw Boom.conflict('Movie already in favorites');
        }

        await User.relatedQuery('favorites').for(userId).relate(movieId);
    }

    async removeFavorite(userId, movieId) {

        const { User } = this.server.models();

        const numDeleted = await User.relatedQuery('favorites').for(userId).unrelate().where('movie_id', movieId);

        if (numDeleted === 0) {
            throw Boom.notFound('Movie not in favorites');
        }
    }
};
