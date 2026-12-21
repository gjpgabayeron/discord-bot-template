# GitHub template repository delivery with manual propagation

The template is delivered as a GitHub template repository ("Use this template") with no CLI scaffolder and no placeholder substitution, and improvements propagate to generated bots by manually copying or cherry-picking — generated bots never depend on the template and carry no template-version field. This trades automation for the ability to audit every change a derived bot receives, which matters more for a personal, single-consumer template than the setup minutes a scaffolder would save.

## Considered Options

- **CLI scaffolder (`npm create`)**: deferred post-v1; premature until more than one bot has been generated from the template by hand.
- **Published package depended on by generated bots**: rejected; coupling every bot to template releases contradicts the manual, cherry-pick maintenance policy.
