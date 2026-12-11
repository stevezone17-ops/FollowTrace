# Instagram relationship exports

In Accounts Center, open **Your information and permissions**, choose **Export your information**, select the Instagram account, and export **Followers and following** to your device in JSON format. Choose **All time** for the most complete comparison. [Meta Accounts Center](https://accountscenter.instagram.com/info_and_permissions/)

Follower files commonly contain arrays of records. Following files commonly wrap the array in `relationships_following`. Numbered follower files are parts of one dataset. Entries can supply a username in `string_list_data[].value`, a profile URL in `href`, a Unix timestamp, or a username in the outer `title`. These are observed formats rather than a versioned Meta schema. [Export field examples](https://www.unfollowtool.com/blog/instagram-data-export-files-explained.html)

Select all relationship JSON files from one export together or select its ZIP. An empty list is valid. Missing relationship files prevent a complete comparison. Counts describe the supplied export date range. A non-mutual relationship says nothing about who previously unfollowed an account.

## Processing contract

Sign in, open the dashboard, browse for files or drop them onto the upload area, and choose **Analyze export**. Reset clears the selected files and results. The fictional demonstration workspace below the upload area uses its own data.

Saving history is a separate opt-in action. Confirm the Instagram account and export date, then consent to store the normalized relationships. Saved snapshots survive page reloads until deleted. See [historical analytics](HISTORICAL_ANALYTICS.md) for the migration, retention details and comparison semantics.

`POST /api/v1/exports/process` requires a Supabase bearer token. Send a ZIP as the raw body with `Content-Type: application/zip`. For loose JSON files, use `application/json` with an array of objects containing `name` (the original basename) and `content` (the UTF-8 JSON text). The endpoint returns counts, normalized relationships, and record diagnostics. Validation errors use the standard FastAPI application error envelope.

The server recognizes `followers.json`, numbered `followers_N.json`, and `following.json` in nested directories. Lists may be bare or wrapped in `relationships_followers` or `relationships_following`. Numbered parts must start at one and be consecutive. A missing final part or files mixed from different exports cannot always be detected. HTML and encrypted archives are unsupported. Unrelated safe archive entries are ignored.

Limits per request are 8 MiB by default for the wire body and the sum of expanded archive sizes, 512 archive entries, a 200:1 expansion ratio, 128 loose files, and 100,000 relationship records. The backend byte ceiling is configurable with `EXPORT_BYTES_LIMIT`. The browser also checks the selected files against 8 MiB. JSON wrapping and escaping count toward the wire limit. Two requests per API worker can process concurrently. Archive entries are read in memory. No upload or result is written to disk, a database, or browser storage. Reloading the dashboard clears the results.

Usernames are matched case-insensitively. Each direction is deduplicated independently. Duplicate observations retain the newest available timestamp in that direction. Missing or invalid optional timestamps are shown as unavailable. Records without a usable username are counted and excluded. Links are reconstructed from validated usernames on the Instagram host. Results are sorted by normalized username.

Mutual share is the intersection divided by the union of both sets. Following reciprocity is the intersection divided by the following count. Both are percentages, rounded to two decimals, and return zero for an empty denominator. The difference sets describe current relationships in the supplied files.
