import path from 'node:path';
import { savedList } from '../../lib/savedList.ts';
import { parsePosts, POSTS } from './posts.ts';

export const LANDING_POSTS_TAG = 'landing-posts';

/** The posts the owner picked for the landing page on /review, in their order. */
const posts = savedList({
  name: 'landing/posts.json',
  file: path.join(/* turbopackIgnore: true */ process.env.POSTS_FILE ?? path.join(process.cwd(), 'data', 'posts.json')),
  tag: LANDING_POSTS_TAG,
  parse: parsePosts,
  ready: POSTS,
});

export const readPosts = posts.read;
export const writePosts = posts.write;
export const landingPosts = posts.forPage;
