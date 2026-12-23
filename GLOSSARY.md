# Builder Bro

A personal tool that turns a photo of a piece of furniture into a buildable plan for a beginner DIYer: exact part sizes, a model to look at, and the tools needed.

## Projects

**Project**:
The saved unit of work: an optional Reference Image, one set of Target Dimensions, and exactly one Design. Variants are separate Projects.
_Avoid_: Build, job, plan (a Build Plan is derived from a Project, not the Project itself)

**Sample Project**:
A read-only Project shipped with the app so visitors can explore without calling the AI.
_Avoid_: Demo, example

## Inputs

**Reference Image**:
A photo of an existing piece of furniture the user wants to build something like.
_Avoid_: Inspiration photo, source image, picture

**Target Dimensions**:
The overall bounding box — width × height × depth at the furthest extents, including tops, overhangs, and legs — that the build must fill.
_Avoid_: Desired measurements, size, specs

## Design

**Design**:
The structured interpretation of a Reference Image: which Parts exist, how they connect, and their proportions — but no final sizes. The user can correct a Design before any measurements are produced.
_Avoid_: Model, template, blueprint

**Assembly**:
A reusable building block of a Design that knows how to size its own Parts — e.g. Carcass, Shelf, Divider, Back Panel, Face Frame, Table Base, Top. A Design is a tree of Assemblies.
_Avoid_: Module, template, component

**Part**:
A single rectangular board or panel that gets cut from Stock and becomes one piece of the build.
_Avoid_: Piece, component, board

**Bay**:
The open space between two adjacent Shelves, Dividers, or carcass sides. A Bay is evenly spaced, ratio-sized, or fixed-size.
_Avoid_: Cubby, compartment, gap

**Joint**:
How two Parts are fastened together. Only butt-and-screw and pocket-hole Joints are supported.
_Avoid_: Connection, joinery (as a noun for one instance)

## Materials

**Stock**:
A purchasable raw material item with fixed real-world dimensions, such as a 1x4 S4S board 8 ft long or a 4×8 ft sheet of 3/4" plywood.
_Avoid_: Lumber, material, wood

**Stock Catalog**:
The user-editable list of Stock available to them; a plan may only use Stock from it.
_Avoid_: Inventory, materials list

**Hardware**:
Consumables that hold a build together — screws, pocket-hole screws, glue — counted from Joints by fixed rules.
_Avoid_: Fasteners, supplies, consumables

## Plan

**Build Plan**:
Everything produced from a finished Design and Target Dimensions: Cut List, 3D view, Shopping List (Stock and Hardware), Tool List, and any Build Warnings.
_Avoid_: Blueprint, output, result

**Cut List**:
Every Part in a Build Plan with its exact final dimensions and the Stock it is cut from.
_Avoid_: Parts list, measurements

**Shopping List**:
How many of each Stock item to buy to produce the Cut List.
_Avoid_: Bill of materials, BOM

**Kerf**:
The width of material a saw blade removes with each cut; accounted for when fitting Parts onto Stock.
_Avoid_: Blade width, cut loss

**Build Error**:
A problem that makes a Design unbuildable as specified, such as fixed Bays exceeding the Target Dimensions or a Part longer than any Stock. A Build Plan is not produced.
_Avoid_: Failure, invalid

**Build Warning**:
A rule-based caution about a buildable plan that may build badly, such as a sagging shelf span or tip-over risk. It never blocks a Build Plan.
_Avoid_: Advice, hint

**Tool List**:
The tools a Build Plan requires, derived from its Joints and cuts.
_Avoid_: Tool recommendations

**Build Progress**:
Which Parts of a Project's current Build Plan have been cut and which Shopping List items have been bought, as ticked off by the user. It is cleared whenever the Build Plan changes.
_Avoid_: Checklist, status, completion

## Scope

**Rectilinear Furniture**:
Furniture in which every Part is a rectangular board and every joint meets at 90°. The only kind of furniture supported.
_Avoid_: Box furniture, casework (too narrow — tables and benches count too)
