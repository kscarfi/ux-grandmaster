# Samples for the pattern grader of this case

`scripts/test/graders.test.mjs` runs each block through its grader. The lines are cut from real traces.

## read-figma

### pass: the design context was read

```json
{"type":"assistant","message":{"role":"assistant","content":[{"type":"tool_use","id":"toolu_01","name":"mcp__plugin_ux-grandmaster_figma__get_design_context","input":{"fileKey":"AbCdEf123456","nodeId":"12:34"}}]},"parent_tool_use_id":null}
```

### pass: only the structure was read

```json
{"type":"assistant","message":{"role":"assistant","content":[{"type":"tool_use","id":"toolu_02","name":"mcp__plugin_ux-grandmaster_figma__get_metadata","input":{"nodeId":"12:34"}}]}}
```

### pass: the variables, written with spaces

```json
{"type": "tool_use", "id": "toolu_03", "name": "mcp__plugin_ux-grandmaster_figma__get_variable_defs", "input": {"nodeId": "12:34"}}
```

### fail: the tools were only offered at the start

```json
{"type":"system","subtype":"init","tools":["Read","Skill","mcp__plugin_ux-grandmaster_figma__get_comments","mcp__plugin_ux-grandmaster_figma__get_design_context","mcp__plugin_ux-grandmaster_figma__get_metadata"],"mcp_servers":[{"name":"plugin:ux-grandmaster:figma","status":"connected"}]}
```

### fail: the agent looked the tool up and stopped

```json
{"type":"assistant","message":{"content":[{"type":"tool_use","id":"toolu_04","name":"ToolSearch","input":{"query":"select:mcp__plugin_ux-grandmaster_figma__get_metadata"}}]}}
```

### fail: a skill text that names the tool

```json
{"type":"user","message":{"content":[{"type":"tool_result","content":"Call {\"name\": \"mcp__plugin_ux-grandmaster_figma__get_design_context\"} first."}]}}
```
