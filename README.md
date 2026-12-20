# sheva360
this is my first tool app

## Run the app

GitHub Pages can serve the HTML files, but it cannot process the `/login` form. Run the app on a Node.js host such as Render instead. The included `render.yaml` configures the web service.

On Render, set the `SHO1_PASSWORD` environment variable to the password for username `sho1`. For the currently requested credentials, set it to `123`; use a stronger password before making the site public. Render generates `SESSION_SECRET` automatically.

To run locally, set `SHO1_PASSWORD` and a `SESSION_SECRET` of at least 32 characters, then run `node server.mjs`. The server listens on port 3000 by default. Run the login checks with `node --test`.
