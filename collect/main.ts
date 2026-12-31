import Tool, { tools } from "./Tool";
import checkDataFileSizes from "../common/checkDataFileSizes";


// Helper to get all needs for a tool (flattened)
function getNeeds(tool: Tool): string[] {
  return Array.isArray(tool.needs) ? tool.needs : [];
}

// Topological sort based on 'needs' property
function sortToolsByNeeds(tools: Tool[]): Tool[] {
  const toolMap = new Map<string, Tool>();
  const nameMap = new Map<Tool, string>();
  // Assume each tool has a unique 'name' property
  for (const tool of tools) {
    if (tool.name) {
      toolMap.set(tool.name, tool);
      nameMap.set(tool, tool.name);
    }
  }

  const visited = new Set<string>();
  const sorted: Tool[] = [];

  function visit(tool: Tool) {
    const name = nameMap.get(tool);
    if (!name || visited.has(name)) return;
    visited.add(name);
    for (const need of getNeeds(tool)) {
      const dep = toolMap.get(need);
      if (dep) visit(dep);
    }
    sorted.push(tool);
  }

  for (const tool of tools) {
    visit(tool);
  }
  return sorted;
}

// Linter: check that every 'needs' of a tool is another tool
function lintToolNeeds(tools: Tool[]) {
  const toolNames = new Set(tools.map((t) => t.name));
  let hasError = false;
  for (const tool of tools) {
    const needs = getNeeds(tool);
    for (const need of needs) {
      if (!toolNames.has(need)) {
        // eslint-disable-next-line no-console
        console.error(
          `Tool '${tool.name}' needs '${need}', but no such tool exists.`
        );
        hasError = true;
      }
    }
  }
  if (hasError) {
    throw new Error("Tool needs validation failed.");
  }
}

async function runToolsInOrder() {
  lintToolNeeds(tools);
  const sortedTools = sortToolsByNeeds(tools);
  const errors: { name: string; error: any }[] = [];
  const failed = new Set<string>();
  for (const tool of sortedTools) {
    const failedNeeds = getNeeds(tool).filter((need) => failed.has(need));
    if (failedNeeds.length > 0) {
      const error = new Error(`Dependencies failed: ${failedNeeds.join(", ")}`);
      console.error(`Skipping tool: ${tool.name}: ${error.message}`);
      failed.add(tool.name);
      errors.push({ name: tool.name, error });
      continue;
    }
    if (typeof tool.run === "function") {
      // eslint-disable-next-line no-console
      console.log(`Running tool: ${tool.name}`);
      try {
        await tool.run();
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error(`Tool failed: ${tool.name}`);
        console.error(e);
        failed.add(tool.name);
        errors.push({ name: tool.name, error: e });
      }
    }
  }
  if (errors.length > 0) {
    // eslint-disable-next-line no-console
    console.error("\nSome tools failed:");
    for (const err of errors) {
      // eslint-disable-next-line no-console
      console.error(`- ${err.name}:`, err.error);
    }
    throw new Error("One or more tools failed.");
  }
  checkDataFileSizes();
}

// Run the tools
runToolsInOrder().catch((e) => {
  // eslint-disable-next-line no-console
  console.error("Error running tools:", e);
  process.exit(1);
});
