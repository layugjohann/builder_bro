# Designs are trees of composable Assemblies

A Design is expressed as a tree of a small set of Assemblies (v1: Carcass, Shelf, Divider, Back Panel, Face Frame, Table Base, Top), each owning the sizing rules for its own Parts. We rejected whole-furniture templates (reliable but can't represent anything off-template) and free-form 3D part placement (flexible but puts the AI back in charge of geometry, contradicting ADR-0001). Adding furniture coverage means adding an Assembly, not a template.

Doors and drawers are deliberately excluded from v1: slide clearances, hinge overlays and reveals are a large step up in complexity and hardware. When the AI sees them it flags them as unsupported and plans the open carcass behind them. They are future Assemblies, not a different model.
