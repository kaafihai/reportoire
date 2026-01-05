# reportoire
All your test report are belong to us!

- XML files for testing
- Parse XML to get Status(passed, failed, skipped, etc.), timestamps,
- TODO research JUnit XML
- TODO ER Diagrams for storing test runs/etc for DB storage
- 

What are the important views? - what does the user NEED to know?

users:
- manager
    - per app:
        - values
            - failure %
            - trend lines
        - metrics
            - user issue reports
            - tests pass/fail
            - planned work completions
            - builds / rollouts / deployments
- developers
    - test report & stack traces for failed tests
    - coverage
    - associated staging runs
    - linter, all the cheap tests
- ops
    - what broke prod (all candidate breakers)
    - links

# app 1


           / t1 t2 t3 t4
component | O X O O O X
component | X 0 0 0 0 0
component | X X X 0 X 0

JUnit XMLs are supported by:
Se[Selenium]
Pw[Playwright]
Cr[Crypress]
Xu[xUnit]
Pm[Postman]
Hs[Hoppscotch]
Br[Bruno]
Ju[JUnit]
Pt[pytest]


https://llg.cubic.org/docs/junit/
https://github.com/nextest-rs/quick-junit/tree/main
