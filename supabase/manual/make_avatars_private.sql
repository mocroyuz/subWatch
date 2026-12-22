-- Point 11. Run this ONLY after the version of the site that reads photos through signed URLs is live,
-- otherwise profile photos disappear on the older version.
update storage.buckets set public = false where id = 'avatars';
