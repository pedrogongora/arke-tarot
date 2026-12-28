# Known Issues

Found in the code review of 2026-12-27. Remove entries as they are fixed.

## Technical Debt

1. Tests cover pure logic and data only; there are no component or browser tests.
2. Card pages kept for offline use can lose their styling after a deployment that changes the CSS, until they are visited online again.
