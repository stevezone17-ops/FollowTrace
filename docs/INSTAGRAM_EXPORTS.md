# Instagram relationship exports

In Accounts Center, open **Your information and permissions**, choose **Export your information**, select the Instagram account, and export **Followers and following** to your device in JSON format. Choose **All time** for the most complete comparison. [Meta Accounts Center](https://accountscenter.instagram.com/info_and_permissions/)

Follower files commonly contain arrays of records. Following files commonly wrap the array in `relationships_following`. Numbered follower files are parts of one dataset. Entries can supply a username in `string_list_data[].value`, a profile URL in `href`, a Unix timestamp, or a username in the outer `title`. These are observed formats rather than a versioned Meta schema. [Export field examples](https://www.unfollowtool.com/blog/instagram-data-export-files-explained.html)

Select all relationship JSON files from one export together or select its ZIP. An empty list is valid. Missing relationship files prevent a complete comparison. Counts describe the supplied export date range. A non-mutual relationship says nothing about who previously unfollowed an account.
