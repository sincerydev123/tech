# tech

Windows desktop tools built with Electron. They run on Windows 7, 10 and 11 (32-bit and 64-bit),
with the user interface in English, Chinese and Russian.

## Downloads

The **Releases** page has six downloads: for each tool, the ready-to-run program with its
user manuals, and the complete source with all dependencies, the Node.js installers and the
developer manual. Nothing else has to be downloaded.

## Development setup (offline)

1. Install Node.js from the folder `Node.js` (x64 for 64-bit Windows, x86 for 32-bit Windows).
2. Double-click `setup.cmd` in the project folder. It installs the dependencies from the
   `packages` folder and runs the tests.

The developer manuals are in `Developer manual/` (PDF and Word).

Some files in `packages/` have long paths. On Windows, clone with
`git clone -c core.longpaths=true <address>`, or download a source ZIP from the Releases page.
