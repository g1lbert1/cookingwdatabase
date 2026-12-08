import {dbConnection} from './mongoConnection.js';

const getCollectionFn = (collection) => {
  let _col = undefined;

  return async () => {
    if (!_col) {
      const db = await dbConnection();
      _col = await db.collection(collection);
    }

    return _col;
  };
};

export const recipes = getCollectionFn('recipes');
export const users = getCollectionFn('users');
// One row per (recipeId, userId). See config/indexes.js for the unique index.
export const likes = getCollectionFn('likes');
export const favorites = getCollectionFn('favorites');
// { recipeId, authorId, body, createdAt }. recipes.commentCount mirrors the count.
export const comments = getCollectionFn('comments');
// Site-wide singletons keyed by a string _id. { _id: 'dailyMessage', text, updatedAt, updatedBy }.
export const site = getCollectionFn('site');
