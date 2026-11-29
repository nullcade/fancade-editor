import { Game } from "custom_modules/GameFormat";
import React, { useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import Monaco from "monaco-editor";
import { CaseSensitive, Hammer, Save } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "components/ui/dialog";
import { Button } from "components/ui/button";
import { LoadingButton } from "components/ui/loading-button";
import { parse, fancadeResult } from "custom_modules/FanScript";
import { cn } from "lib/utils";
import FanScript from "../../custom_modules/FanScript/fanscript.dts?raw";
import { nanoid } from "nanoid";
import * as prettier from "prettier/standalone";
import * as parserTs from "prettier/parser-typescript";
import * as prettierPluginEstree from "prettier/plugins/estree";

function ScriptTab({
  game,
  setGame,
}: {
  game: Game.Data;
  setGame: React.Dispatch<React.SetStateAction<Game.Data>>;
}) {
  const script = useRef<Monaco.editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<typeof Monaco.editor | null>(null);
  const [buildable, setBuildable] = useState<boolean>(false);
  const [building, setBuilding] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [formatting, setFormatting] = useState<boolean>(false);
  const [builded, setBuilded] = useState<boolean>(false);
  const [saved, setSaved] = useState<boolean>(false);
  const [formatted, setFormatted] = useState<boolean>(false);
  const [errorDialogOpen, setErrorDialogOpen] = useState<boolean>(false);
  const dialogTitle = useRef<string>("");
  const dialogBody = useRef<string>("");
  return (
    <div className="flex h-full flex-col flex-nowrap">
      <Dialog open={errorDialogOpen} onOpenChange={setErrorDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dialogTitle.current}</DialogTitle>
          </DialogHeader>
          <p className="whitespace-pre-wrap text-sm text-muted-foreground">
            {dialogBody.current}
          </p>
          <DialogFooter>
            <Button onClick={() => setErrorDialogOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <div className="flex flex-row flex-nowrap gap-2 px-2 pb-2 pt-2">
        <LoadingButton
          variant="outline"
          loading={saving}
          disabled={script.current === null}
          className={cn("flex-1", saved && "text-green-500")}
          onClick={() => {
            if (saving || script.current === null) return;
            setSaving(true);
            if (game.script)
              game.chunks = game.chunks.filter(
                (value) => !(value.uuid === game.script?.uuid),
              );
            game.script = {
              uuid: game.script?.uuid ?? nanoid(),
              code: script.current.getValue(),
            };
            setSaving(false);
            setSaved(true);
            setTimeout(() => setSaved(false), 1000);
          }}
        >
          <Save />
          Save
        </LoadingButton>
        <LoadingButton
          size="icon"
          loading={formatting}
          disabled={script.current === null}
          aria-label="Format"
          className={formatted ? "text-green-500" : undefined}
          onClick={async () => {
            if (formatting || script.current === null) return;
            setFormatting(true);
            const text = await prettier
              .format(script.current.getValue(), {
                parser: "typescript",
                plugins: [parserTs as any, prettierPluginEstree as any],
              });
            script.current?.setValue(text);
            setFormatting(false);
            setFormatted(true);
            setTimeout(() => setFormatted(false), 1000);
          }}
        >
          <CaseSensitive />
        </LoadingButton>
        <LoadingButton
          variant="outline"
          loading={building}
          disabled={!buildable || building}
          className={cn("flex-1", builded && "text-green-500")}
          onClick={() => {
            if (building || script.current === null) return;
            setBuilding(true);
            setSaving(true);
            if (game.script)
              game.chunks = game.chunks.filter(
                (value) => !(value.uuid === game.script?.uuid),
              );
            game.script = {
              uuid: game.script?.uuid ?? nanoid(),
              code: script.current.getValue(),
            };
            try {
              const parsed = parse(game.script.code, game.chunks);
              game.chunks.push(
                ...fancadeResult(parsed, game.chunks, game.script.uuid),
              );
            } catch (error) {
              dialogTitle.current = "Compilation Error";
              dialogBody.current = (error as Error).message;
              setErrorDialogOpen(true);
            }
            setBuilding(false);
            setSaving(false);
            setBuilded(true);
            setSaved(true);
            setTimeout(() => {
              setBuilded(false);
              setSaved(false);
            }, 1000);
          }}
        >
          <Hammer />
          Build
        </LoadingButton>
      </div>
      <Editor
        height="100%"
        theme="vs-dark"
        language="typescript"
        defaultValue={
          game.script?.code ??
          '"Touch To Win";\n\nonTouch(Touching.Begins, Count.First, () => {\n\twin();\n});'
        }
        options={{
          fontFamily: "JetBrainsMono-Regular",
          fontLigatures: true,
        }}
        onMount={(value, monaco) => {
          script.current = value;
          monacoRef.current = monaco.editor;
          setBuildable(
            monaco.editor.getModelMarkers({ owner: "typescript" }).length === 0,
          );
        }}
        onChange={() => {
          setBuildable(true);
        }}
        onValidate={() =>
          setBuildable(
            (monacoRef.current?.getModelMarkers({ owner: "typescript" })
              .length ?? 1) === 0,
          )
        }
        beforeMount={(monaco) => {
          monaco.languages.typescript.typescriptDefaults.setEagerModelSync(
            true,
          );
          monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
            ...monaco.languages.typescript.typescriptDefaults.getCompilerOptions(),
            // noLib: true,
            lib: ["es2015.iterable"],
          });
          monaco.editor.EditorOptions.fontFamily.applyUpdate(
            "JetBrainsMono-Regular",
            "JetBrainsMono-Regular",
          );
          fetch(FanScript).then((response) =>
            response
              .text()
              .then((fileContent) =>
                monaco.languages.typescript.typescriptDefaults.addExtraLib(
                  fileContent,
                  "FanScript.d.ts",
                ),
              ),
          );
        }}
      />
    </div>
  );
}

export default ScriptTab;