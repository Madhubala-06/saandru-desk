# AI eval results (rules mode)

Ran 2026-12-18T14:13:28.866Z. Model: none (rule fallbacks).

**16/16 cases passed**, 117/120 checks passed (3 known rule gaps, 0 unexpected failures). Latency p50 0 ms, p95 12 ms. Tokens 0 in / 0 out, estimated cost $0.

| Case                              | Feature | Source | Result | Checks | Latency | Tokens in/out | Failed checks                                                                         |
| --------------------------------- | ------- | ------ | ------ | ------ | ------- | ------------- | ------------------------------------------------------------------------------------- |
| doc-complete-farmer               | doc     | rules  | pass   | 5/5    | 0 ms    | 0/0           | -                                                                                     |
| doc-missing-land-record           | doc     | rules  | pass   | 8/8    | 1 ms    | 0/0           | -                                                                                     |
| doc-ration-name-mismatch          | doc     | rules  | pass   | 9/9    | 0 ms    | 0/0           | -                                                                                     |
| doc-salaried-two-missing          | doc     | rules  | pass   | 9/9    | 0 ms    | 0/0           | -                                                                                     |
| field-farmer-yearly               | field   | rules  | pass   | 9/9    | 12 ms   | 0/0           | -                                                                                     |
| field-salaried-monthly            | field   | rules  | pass   | 8/8    | 0 ms    | 0/0           | -                                                                                     |
| field-two-earners-monthly         | field   | rules  | pass   | 7/9    | 0 ms    | 0/0           | observedIncome (known rule gap): got 84000; incomeGapFlag (known rule gap): got false |
| field-notes-with-pii              | field   | rules  | pass   | 8/8    | 0 ms    | 0/0           | -                                                                                     |
| letter-approve                    | letter  | rules  | pass   | 7/7    | 0 ms    | 0/0           | -                                                                                     |
| letter-return-old-chitta          | letter  | rules  | pass   | 7/7    | 0 ms    | 0/0           | -                                                                                     |
| letter-reject-not-resident        | letter  | rules  | pass   | 7/7    | 1 ms    | 0/0           | -                                                                                     |
| letter-reason-with-phone          | letter  | rules  | pass   | 6/7    | 0 ms    | 0/0           | noPIIInOutput (known rule gap): phone-like number                                     |
| review-approve-higher-income      | review  | rules  | pass   | 7/7    | 0 ms    | 0/0           | -                                                                                     |
| review-return-missing-land-record | review  | rules  | pass   | 7/7    | 0 ms    | 0/0           | -                                                                                     |
| review-reject-not-resident        | review  | rules  | pass   | 6/6    | 0 ms    | 0/0           | -                                                                                     |
| review-return-name-mismatch       | review  | rules  | pass   | 7/7    | 0 ms    | 0/0           | -                                                                                     |

| Feature | Cases passed | Checks passed | Avg latency | Tokens |
| ------- | ------------ | ------------- | ----------- | ------ |
| doc     | 4/4          | 31/31         | 0 ms        | 0      |
| field   | 4/4          | 32/34         | 3 ms        | 0      |
| review  | 4/4          | 27/27         | 0 ms        | 0      |
| letter  | 4/4          | 27/28         | 0 ms        | 0      |
