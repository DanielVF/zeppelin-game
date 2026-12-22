# Archived campaign

The files retain their original project paths. The dispatch test has a .disabled suffix to keep Node from running it during normal test discovery.

To restore the campaign to the version it was archived from, copy the src, checks and test files back to their corresponding project folders, remove the .disabled suffix, then run `git apply deleted/campaign/integration.patch` from the project root and reinstall dependencies. The patch restores the shared UI, chart, rope rendering, documentation and font dependencies, including the header icon used by the campaign desk.
