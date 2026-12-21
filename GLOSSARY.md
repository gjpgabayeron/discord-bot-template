# Discord Bot Template

The template is a personal starting point for Discord bots: a baseline that
encodes one set of conventions so every new bot skips the same setup work.
Services and commands are copied into each derived bot, never shared as a
dependency.

## Language

**Template**:
The repository a new bot is started from. Improvements to it propagate to
derived bots by hand.
_Avoid_: boilerplate, starter kit, generator

**Generated Bot**:
A bot project created from the **Template** and thereafter independent of it.
_Avoid_: clone, fork, instance

**Command**:
A local module that defines one Discord command's behavior.
_Avoid_: slash command (for the module itself)

**Application Command**:
The definition registered with Discord that a **Command** produces. A
**Command** and its **Application Command** are different things connected
by identity: type plus name.
_Avoid_: command (when the registered definition is meant)

**Event Handler**:
A local module that reacts to one gateway event.
_Avoid_: event (for the module itself)

**Gateway Event**:
Something Discord emits. An **Event Handler** subscribes to exactly one
**Gateway Event**; several **Event Handlers** may subscribe to the same one.
_Avoid_: event hook, listener (for the module)

**Service**:
An instantiated capability a **Generated Bot** builds at startup. A
**Service** is the built thing living on the client, not the factory that
builds it.
_Avoid_: module, plugin

**Client**:
The augmented discord.js client object a **Generated Bot** runs. The bot
itself is not the **Client**.
_Avoid_: bot (for the object)

**Interaction Router**:
The one **Handler** that receives every interaction and dispatches it to a
**Command**. Loaders load; only the **Interaction Router** handles.
_Avoid_: handler (for loaders), dispatcher
