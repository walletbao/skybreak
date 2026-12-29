# SKYBREAK 7.0 | JetBrains development notes

SKYBREAK is my solo project. I directed the game's design and evaluated playable builds. AI coding agents handled implementation, automated tests and command-line inspections with **IntelliJ IDEA 2026.3.2 (IU-263.9005.84)**. A single Web module let IDEA inspect the browser scripts and their callers together. The results below are static findings from IDEA, not AI-generated estimates. No Junie or Air use is claimed. [Short workflow story](AI_SHOWCASE.md).

## What changed

| Selected IDEA inspection | Baseline | 7.0 | Decision |
| --- | ---: | ---: | --- |
| JSCheckFunctionSignatures | 7 | 0 | Made the pointer event optional at [start](arcade.js#L220) for four callers without one. Updated three viewer fixtures whose callbacks were inferred to return only null. |
| PointlessBooleanExpressionJS | 1 | 0 | Changed [Take Over](arcade.js#L246) to use the success result of starting a turn rather than inspecting a side effect. A second window can already own the station. |
| CommaExpressionJS | 1 | 0 | Made the easing calculation evaluate the clamped input once, explicitly. |

These are counts of reported problems for three inspection IDs, **not** crashes or a clean bill of health. Other findings remained, including dynamic CSS selectors and browser globals. The release scan included additional preview, desk and honors code and all seven test files. An incomplete run exhausted system commit space. The release column uses the separate, completed run with a capped JVM. The baseline is a historical measurement, not a second build shipped here.


## Independent packaging pass

The same inspection profile was run again against a fresh copy of the files for distribution. The module and project profile are included in this repository without user settings. The command-line version of the profile is reproduced below.

The log contained 41 code analysis entries: 25 scripts, seven tests, seven stylesheets, one HTML document and one SVG. The embedded audio data script has no separate code analysis line. The three inspections above were enabled and had no findings. Remaining reports are listed here rather than treating exit code zero as a passing grade.

| Inspection | Severity | Count |
| --- | --- | ---: |
| CssUnusedSymbol | WARNING | 315 |
| JSUnresolvedReference | WARNING | 58 |
| JSJQueryEfficiency | WARNING | 44 |
| JSUnusedGlobalSymbols | WARNING | 5 |
| DuplicatedCode | WEAK WARNING | 4 |
| GrazieStyle | STYLE_SUGGESTION | 2 |
| JSDeprecatedSymbols | WEAK WARNING | 1 |
| JSUnusedLocalSymbols | WARNING | 1 |
| UnnecessaryLocalVariableJS | WARNING | 1 |

These include CSS selectors set from scripts and unresolved browser or test names. Static reports do not establish whether the game will work in a venue. Local paths, code excerpts and IDE caches are not part of this table.

## Repeat the release inspection

1. In a private working directory, make a fresh `source/` copy containing the root JS, HTML, CSS and SVG files, `assets/` and all of `tests/`. Open that copy as one **Web** module with the copy as its content root and JavaScript support enabled. Do not import browser profiles or personal IDE settings. Close IDEA before running the command.
2. Save the [inspection profile below](#inspection-profile) as `profile.xml` beside `source/`. Put the IDEA installation's `bin` on your command path. In PowerShell, run from the private working directory with a new output folder for each scan:

```powershell
$source = (Resolve-Path ./source).Path
$profile = (Resolve-Path ./profile.xml).Path
$report = (New-Item -ItemType Directory -Path ./report).FullName
idea64.exe inspect "$source" "$profile" "$report" -d "$source" -v2
```

3. Check the `Analyzing code` log for scope and the inspection catalog for enabled checks. Count `problem` elements by `problem_class` ID and severity in the per-inspection XML, excluding `.descriptions.xml`. Exit status alone does not indicate zero findings. Counts can vary by IDE build, plugins and scope. Keep raw reports private: they can include local paths and source excerpts.

## Check the behavior separately

From the repository root with Node.js 20 or newer, run:

```sh
node --test tests/raid.cjs tests/ops.cjs tests/booth.cjs tests/showcase.cjs
```

These are synthetic state and message tests. Look for the [second-tab refusal](tests/raid.cjs#L124) and [early replay timestamp](tests/booth.cjs#L61). They do not exercise real popup permissions or measure human handoff speed.

## Inspection profile

```xml
<profile version="1.0">
  <option name="myName" value="SKYBREAK 7 - source audit" />
  <inspection_tool class="FunctionWithInconsistentReturnsJS" enabled="true" level="WARNING" enabled_by_default="true" />
  <inspection_tool class="DuplicateConditionJS" enabled="true" level="WARNING" enabled_by_default="true" />
  <inspection_tool class="ConditionalExpressionWithIdenticalBranchesJS" enabled="true" level="WARNING" enabled_by_default="true" />
  <inspection_tool class="IfStatementWithIdenticalBranchesJS" enabled="true" level="WARNING" enabled_by_default="true" />
  <inspection_tool class="JSUnresolvedReference" enabled="true" level="WARNING" enabled_by_default="true" />
  <inspection_tool class="JSCheckFunctionSignatures" enabled="true" level="WARNING" enabled_by_default="true" />
  <inspection_tool class="UnreachableCodeJS" enabled="true" level="WARNING" enabled_by_default="true" />
  <inspection_tool class="ConstantConditionalExpressionJS" enabled="true" level="WARNING" enabled_by_default="true" />
  <inspection_tool class="JSObjectNullOrUndefined" enabled="true" level="WARNING" enabled_by_default="true" />
  <inspection_tool class="JSFileReferences" enabled="true" level="WARNING" enabled_by_default="true" />
  <inspection_tool class="HtmlUnknownTarget" enabled="true" level="WARNING" enabled_by_default="true" />
  <inspection_tool class="XmlDuplicatedId" enabled="true" level="ERROR" enabled_by_default="true" />
  <inspection_tool class="CssUnknownProperty" enabled="true" level="WARNING" enabled_by_default="true" />
</profile>
```
