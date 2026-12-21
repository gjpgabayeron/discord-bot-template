# Composite command keying by type and name

A slash command and a context-menu command may share a name, so commands are keyed in the client collection by `${type}:${name}` — the type from `data.toJSON().type` (1 = chat input, 2 = user context menu, 3 = message context menu) at load time, and from `interaction.commandType` at dispatch time — rather than by name alone, which would silently collide the two.

## Considered Options

- **Name-only keying** (obvious default): rejected; a `/user-info` slash command and a "User Info" context-menu command overwrite each other without any error.
