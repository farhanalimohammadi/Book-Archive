'use strict';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const mdxLoader = require('@mdx-js/loader');

/**
 * Wrapper around @mdx-js/loader that injects remark-gfm for Turbopack,
 * since Turbopack loader options must be JSON-serializable.
 */
module.exports = function mdxGfmLoader(code) {
  const callback = this.async();
  import('remark-gfm').then((gfmModule) => {
    const baseGetOptions = typeof this.getOptions === 'function' ? this.getOptions.bind(this) : () => ({});
    const ctx = Object.create(this, {
      async: { value: () => callback },
      getOptions: {
        value: () => ({
          ...baseGetOptions(),
          remarkPlugins: [gfmModule.default],
        }),
      },
    });
    return mdxLoader.call(ctx, code);
  }, callback);
};
