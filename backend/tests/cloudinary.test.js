import { describe, it, expect } from 'vitest';

import { questionImageFolder, questionImageUrl, questionThumbnailUrl } from '../src/config/cloudinary.js';

describe('question photos in Cloudinary', () => {
    it('keeps each environment in its own folder', () => {
        // tests/setup.js sets NODE_ENV to test before this file loads
        expect(questionImageFolder).toBe('world-quiz/test/questions');
    });

    it('builds the address the frontend shows, letting Cloudinary pick the format and quality', () => {
        const url = questionImageUrl({ public_id: 'world-quiz/test/questions/brazil-q1', version: 1700000000 });
        expect(url).toMatch(
            /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/f_auto,q_auto\/v1700000000\/world-quiz\/test\/questions\/brazil-q1$/,
        );
    });

    it('builds a 96px square for lists, cropped to fill', () => {
        expect(questionThumbnailUrl('world-quiz/test/questions/brazil-q1')).toMatch(
            /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/c_fill,f_auto,h_96,q_auto,w_96\/v1\/world-quiz\/test\/questions\/brazil-q1$/,
        );
    });
});
