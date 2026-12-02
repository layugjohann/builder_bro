# The AI interprets; a deterministic engine calculates

A vision model reading a Reference Image cannot be trusted to emit exact measurements: it hallucinates numbers, ignores material thickness, and produces Parts that don't fit together. So the AI's only job is to propose a Design (Parts, connections, joinery, proportions). Ordinary code then applies the Target Dimensions and material thicknesses to compute every Part size. The AI never outputs a final number, which keeps measurements testable, consistent, and correctable by editing the Design rather than re-prompting.
