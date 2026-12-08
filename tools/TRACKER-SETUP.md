# Activate the private client tracker

Keep this change in draft until the dedicated Supabase project and owner login are ready. Export Backup JSON in every browser profile that has records before switching versions. Keep these files private.

1. In the dedicated project, run the SQL migration in `supabase/migrations/202612060001_client_tracker.sql`. It creates the owner registry and versioned client records. Each client record contains its stage history and document edits so one update saves them together.
2. In Authentication, disable public sign-ups and create the owner's confirmed email/password user. Copy that user's UUID. Run the following once in the project's SQL editor after replacing the placeholder.

   ```sql
   insert into public.tracker_owner (user_id) values ('OWNER_AUTH_UUID');
   ```

3. Set the project URL and **publishable** key in `tools/tracker-config.js`. Keep database passwords, service-role keys and secret keys out of the repository. Ensure the Data API exposes the public schema. The migration restricts table access to the registered owner.
4. Test a preview using a disposable client. Confirm signed-out and non-owner accounts cannot read or change client rows. Sign in as the owner, add a client, edit a quote, print it and verify the edits after signing in from another browser. Edit the same client from two open sessions and confirm the stale session reports a conflict. Export any unsaved edits before reloading.
5. After those checks pass, deploy. Sign in on the original tracker URL in the original browser profile. Choose **Import from this browser**, or **Import** and a backup file. Review the list before confirming. Wait for **Saved** and sign in again to verify counts, stages, notes and history. Import other browser backups separately. Repeated IDs are skipped. For differing copies of an existing client, compare the backups and apply the intended changes manually.
6. Retain backups until reconciliation is complete. The importer leaves the legacy browser copy intact. Unsaved edits live in the current tab until the database confirms them. Use **Retry save** after a network failure. A conflict requires comparing the exported local copy with the newly loaded cloud record.
