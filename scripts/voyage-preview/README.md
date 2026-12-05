# Local Daily Voyage preview

This standalone preview renders the real voyage canvas and saga banner. Its final-arrival practice starts at 494 points, uses a sample character question and listed aliases, and does not connect to accounts, daily answers, rewards, or the database. It is not a complete Daily Voyage.

From the repository root:

```sh
mkdir -p /tmp/pg/voyage-preview
./node_modules/.bin/esbuild scripts/voyage-preview/main.tsx --bundle --platform=browser --format=iife --loader:.woff2=dataurl --outfile=/tmp/pg/voyage-preview/bundle.js --alias:@="$PWD/src" --define:process.env.NODE_ENV='"production"' --define:process.env.NEXT_PUBLIC_TREASURE_UPDATE='"off"'
cp scripts/voyage-preview/index.html /tmp/pg/voyage-preview/index.html
node scripts/voyage-preview/server.cjs
```

Then visit port 8099 and choose **Play final arrival**. To run the browser test against the server, use `node scripts/voyage-preview/test.cjs`; set `CHROMIUM_PATH` if Playwright's browser is not installed.
