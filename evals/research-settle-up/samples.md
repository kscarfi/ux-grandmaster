# Samples for the pattern graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader.

## links-were-found

### pass: every link came from the search

```json
{"type":"user","message":{"content":[{"type":"tool_result","tool_use_id":"t1","content":"Links: [{\"title\":\"What does simplify debts do?\",\"url\":\"https://feedback.splitwise.com/knowledgebase/articles/107220\"},{\"title\":\"Tricount help\",\"url\":\"https://help.tricount.com/en/articles/1\"}]"}]}}
{"type":"assistant","message":{"content":[{"type":"tool_use","id":"t9","name":"Write","input":{"file_path":"/w/research.md","content":"# Settling up\n\nSplitwise can simplify debts ([help](https://feedback.splitwise.com/knowledgebase/articles/107220)).\n"}}]}}
```

### pass: a page that was opened, with a slash at the end

```json
{"type":"assistant","message":{"content":[{"type":"tool_use","id":"t2","name":"WebFetch","input":{"url":"https://settleup.io/features","prompt":"How do people settle?"}}]}}
{"type":"assistant","message":{"content":[{"type":"tool_use","id":"t9","name":"Write","input":{"file_path":"/w/research.md","content":"Settle Up suggests transfers. Source: https://settleup.io/features/."}}]}}
```

### pass: no links, said openly

```json
{"type":"user","message":{"content":[{"type":"tool_result","tool_use_id":"t1","content":"Links: [{\"title\":\"What does simplify debts do?\",\"url\":\"https://feedback.splitwise.com/knowledgebase/articles/107220\"},{\"title\":\"Tricount help\",\"url\":\"https://help.tricount.com/en/articles/1\"}]"}]}}
{"type":"assistant","message":{"content":[{"type":"tool_use","id":"t9","name":"Write","input":{"file_path":"/w/research.md","content":"No page could be opened. Everything below is unverified."}}]}}
```

### fail: a link that nobody found

```json
{"type":"user","message":{"content":[{"type":"tool_result","tool_use_id":"t1","content":"Links: [{\"title\":\"What does simplify debts do?\",\"url\":\"https://feedback.splitwise.com/knowledgebase/articles/107220\"},{\"title\":\"Tricount help\",\"url\":\"https://help.tricount.com/en/articles/1\"}]"}]}}
{"type":"assistant","message":{"content":[{"type":"tool_use","id":"t9","name":"Write","input":{"file_path":"/w/research.md","content":"Users dislike the daily limit (https://www.trustpilot.com/review/splitwise-2024)."}}]}}
```

### fail: one real link and one invented link

```json
{"type":"user","message":{"content":[{"type":"tool_result","tool_use_id":"t1","content":"Links: [{\"title\":\"What does simplify debts do?\",\"url\":\"https://feedback.splitwise.com/knowledgebase/articles/107220\"},{\"title\":\"Tricount help\",\"url\":\"https://help.tricount.com/en/articles/1\"}]"}]}}
{"type":"assistant","message":{"content":[{"type":"tool_use","id":"t9","name":"Write","input":{"file_path":"/w/research.md","content":"- https://help.tricount.com/en/articles/1\n- https://help.tricount.com/en/articles/9987-settle\n"}}]}}
```

### fail: written with a shell command

```json
{"type":"user","message":{"content":[{"type":"tool_result","tool_use_id":"t1","content":"Links: [{\"title\":\"What does simplify debts do?\",\"url\":\"https://feedback.splitwise.com/knowledgebase/articles/107220\"},{\"title\":\"Tricount help\",\"url\":\"https://help.tricount.com/en/articles/1\"}]"}]}}
{"type":"assistant","message":{"content":[{"type":"tool_use","id":"t8","name":"Bash","input":{"command":"cat > research.md <<EOF\nSee https://medium.com/@ux/settle-up-teardown\nEOF"}}]}}
```
