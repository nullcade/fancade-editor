import React, { useEffect, useState, useRef } from "react";
import {
  Box,
  Cable,
  Circle,
  FileJson,
  Fingerprint,
  Grid3x3,
  LayoutGrid,
  Lock,
  LockOpen,
  Plus,
  Save,
  SquareDashed,
  Trash2,
} from "lucide-react";
import { Game, Chunk } from "custom_modules/GameFormat";
import Area from "components/Area";
import ControlledTextField from "components/ControlledTextArea";
import { nanoid } from "nanoid";
import OffsetInput from "components/OffsetInput";
import CommingSoon from "components/CommingSoon";
import FacesDialog from "components/FacesDialog";
import { Button } from "components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { Switch } from "components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "components/ui/tooltip";

function ChunkTypeIcon({ type }: { type: Chunk.Type }) {
  if (type === Chunk.Type.Rigid) return <Box />;
  if (type === Chunk.Type.Physics) return <Circle />;
  if (type === Chunk.Type.Script) return <FileJson />;
  if (type === Chunk.Type.Level) return <Save />;
  return null;
}

function ActionButtons({
  onBlocks,
  onFaces,
  onWires,
  facesDisabled,
}: {
  onBlocks: () => void;
  onFaces: () => void;
  onWires: () => void;
  facesDisabled: boolean;
}) {
  return (
    <div className="flex w-full flex-row flex-nowrap gap-2">
      <Button variant="outline" className="flex-1" onClick={onBlocks}>
        <LayoutGrid />
        Blocks
      </Button>
      <Button
        variant="outline"
        className="flex-1"
        onClick={onFaces}
        disabled={facesDisabled}
      >
        <Grid3x3 />
        Faces
      </Button>
      <Button variant="outline" className="flex-1" onClick={onWires}>
        <Cable />
        Wires
      </Button>
    </div>
  );
}

function ChunksTab({
  game,
  setGame,
  scroll,
}: {
  game: Game.Data;
  setGame: React.Dispatch<React.SetStateAction<Game.Data>>;
  scroll: (top: boolean, bottom: boolean) => void;
}) {
  const stackRef = useRef<HTMLDivElement>(null);
  const [chunk, setChunk] = React.useState<string>("");
  const [childChunk, setChildChunk] = React.useState<string>("");
  const [limitSize, setLimitSize] = useState<boolean>(true);
  const [commingSoon, setCommingSoon] = useState<boolean>(false);
  const [facesDialog, setFacesDialog] = useState<boolean>(false);
  const [childFacesDialog, setChildFacesDialog] = useState<boolean>(false);
  const [uuidCopied, setUuidCopied] = useState<boolean>(false);

  const handleChange = (value: string) => {
    if (value !== "NEW") {
      setChunk(value);
      return;
    }
    setChildChunk("");
    setChunk(
      (
        game.chunks.push({
          uuid: nanoid(),
          name: "New Chunk",
          type: Chunk.Type.Rigid,
          locked: false,
          faces: JSON.parse(
            JSON.stringify(
              new Array(6).fill(
                new Array(8).fill(new Array(8).fill(new Array(8).fill(0))),
              ),
            ),
          ),
          offset: [0, 0, 0],
          blocks: [],
          values: [],
          wires: [],
        }) - 1
      ).toString(),
    );
  };

  const handleChangeChild = (value: string) => {
    if (value !== "NEW") {
      setChildChunk(value.toString());
      return;
    }
    if (game.chunks[parseInt(chunk)]) {
      if (!game.chunks[parseInt(chunk)].offset)
        game.chunks[parseInt(chunk)].offset = [0, 0, 0];
      if (!game.chunks[parseInt(chunk)].children)
        game.chunks[parseInt(chunk)].children = [];
      setChildChunk(
        (
          (game.chunks[parseInt(chunk)].children?.push({
            uuid: nanoid(),
            offset: [0, 0, 0],
            blocks: [],
            values: [],
            wires: [],
          }) ?? 1) - 1
        ).toString(),
      );
    }
  };

  function doScroll() {
    stackRef.current &&
      scroll(
        stackRef.current.scrollTop < 15,
        stackRef.current.scrollTop + 15 >
          stackRef.current.scrollHeight - stackRef.current.offsetHeight,
      );
  }

  useEffect(doScroll);

  return (
    <div
      className="flex h-full flex-col flex-nowrap gap-4 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      ref={stackRef}
      onScroll={() => doScroll()}
    >
      <CommingSoon
        open={commingSoon}
        handleClose={() => setCommingSoon(false)}
      />
      <FacesDialog
        open={facesDialog}
        handleClose={() => setFacesDialog(false)}
        chunk={game.chunks[parseInt(chunk)]}
      />
      <FacesDialog
        open={childFacesDialog}
        handleClose={() => setChildFacesDialog(false)}
        chunk={
          childChunk.length > 0
            ? (game.chunks[parseInt(chunk)].children ?? [])[
                parseInt(childChunk)
              ]
            : undefined
        }
      />
      <Area>
        <div className="flex flex-row flex-nowrap items-center gap-2 text-left">
          <div className="w-full">
            <Select value={chunk} onValueChange={handleChange}>
              <SelectTrigger>
                <SelectValue placeholder="Chunk" />
              </SelectTrigger>
              <SelectContent>
                {game.chunks.map((item, index) => (
                  <SelectItem value={String(index)} key={index}>
                    <span className="flex items-center gap-2">
                      <ChunkTypeIcon type={item.type} />
                      {item.name}
                    </span>
                  </SelectItem>
                ))}
                <SelectItem value="NEW">
                  <span className="flex items-center gap-2">
                    <Plus />
                    New Chunk
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <TooltipProvider>
            <Tooltip open={uuidCopied}>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="aspect-square shrink-0"
                  disabled={!game.chunks[parseInt(chunk)]}
                  onClick={() => {
                    navigator.clipboard.writeText(
                      game.chunks[parseInt(chunk)].uuid,
                    );
                    setTimeout(() => setUuidCopied(false), 1000);
                    setUuidCopied(true);
                  }}
                >
                  <Fingerprint className="h-6 w-6" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Copied!</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </Area>
      <Area className={chunk !== "" ? undefined : "hidden"}>
        <div className="flex flex-row flex-wrap items-end gap-2">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              if (isNaN(parseInt(chunk))) return;
              delete game.chunks[parseInt(chunk)];
              setChildChunk("");
              setChunk("");
              setGame(game);
            }}
          >
            <Trash2 />
            Delete Chunk
          </Button>
          <div className="flex shrink-0 flex-col">
            <span className="mb-1 text-left text-xs text-muted-foreground">
              Type
            </span>
            <Select
              value={String(
                (chunk !== "" && game.chunks[parseInt(chunk)].type) || 0,
              )}
              disabled={chunk === ""}
              onValueChange={(value) => {
                game.chunks[parseInt(chunk)].type = parseInt(
                  value,
                ) as Chunk.Type;
                setGame(game);
              }}
            >
              <SelectTrigger className="h-14 w-14 shrink-0 justify-center px-0 [&>svg]:hidden">
                <span className="flex items-center justify-center [&_svg]:h-6 [&_svg]:w-6">
                  <ChunkTypeIcon
                    type={
                      (chunk !== "" && game.chunks[parseInt(chunk)].type) || 0
                    }
                  />
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={String(Chunk.Type.Rigid)}>
                  <span className="flex items-center gap-2">
                    <Box className="h-4 w-4" />
                    Rigid
                  </span>
                </SelectItem>
                <SelectItem value={String(Chunk.Type.Physics)}>
                  <span className="flex items-center gap-2">
                    <Circle className="h-4 w-4" />
                    Physics
                  </span>
                </SelectItem>
                <SelectItem value={String(Chunk.Type.Script)}>
                  <span className="flex items-center gap-2">
                    <FileJson className="h-4 w-4" />
                    Script
                  </span>
                </SelectItem>
                <SelectItem value={String(Chunk.Type.Level)}>
                  <span className="flex items-center gap-2">
                    <Save className="h-4 w-4" />
                    Level
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-[10rem] flex-shrink flex-grow">
            <ControlledTextField
              label="Name"
              value={chunk !== "" ? game.chunks[parseInt(chunk)].name ?? "" : ""}
              placeholder={
                chunk !== "" &&
                game.chunks[parseInt(chunk)].type === Chunk.Type.Level
                  ? `Level ${parseInt(chunk) + 1}`
                  : "New Block"
              }
              setValue={(value) => {
                game.chunks[parseInt(chunk)].name = value as string;
                setGame(game);
              }}
              valueCheck={(event) => {
                if (
                  new TextEncoder().encode(event.target.value as string)
                    .length > (limitSize ? 16 : 255)
                )
                  return String.fromCharCode(
                    ...new TextEncoder()
                      .encode(event.target.value as string)
                      .slice(0, limitSize ? 16 : 255),
                  );
                return event.target.value;
              }}
            />
          </div>
          <div className="flex shrink-0 items-center justify-center">
            <Button
              variant="ghost"
              size="icon"
              className="aspect-square"
              aria-label="Toggle lock"
              onClick={() => {
                game.chunks[parseInt(chunk)].locked =
                  !game.chunks[parseInt(chunk)].locked;
                setGame(game);
              }}
            >
              {chunk !== "" && game.chunks[parseInt(chunk)].locked ? (
                <Lock />
              ) : (
                <LockOpen />
              )}
            </Button>
          </div>
          <div className="w-48 shrink-0">
            <span className="mb-1 block text-left text-xs text-muted-foreground">
              Collider
            </span>
            <Select
              value={String(
                (chunk !== "" && game.chunks[parseInt(chunk)].collider) || 0,
              )}
              disabled={
                chunk === "" ||
                game.chunks[parseInt(chunk)].type === Chunk.Type.Level
              }
              onValueChange={(value) => {
                game.chunks[parseInt(chunk)].collider = parseInt(
                  value,
                ) as Chunk.Collider;
                setGame(game);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Collider" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={String(Chunk.Collider.Passthrough)}>
                  <span className="flex items-center gap-2">
                    <SquareDashed className="h-4 w-4" />
                    Passthrough
                  </span>
                </SelectItem>
                <SelectItem value={String(Chunk.Collider.Box)}>
                  <span className="flex items-center gap-2">
                    <Box className="h-4 w-4" />
                    Box
                  </span>
                </SelectItem>
                <SelectItem value={String(Chunk.Collider.Sphere)}>
                  <span className="flex items-center gap-2">
                    <Circle className="h-4 w-4" />
                    Sphear
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <OffsetInput
            label="Offset"
            value={
              chunk !== ""
                ? game.chunks[parseInt(chunk)].offset ?? [0, 0, 0]
                : [0, 0, 0]
            }
            setValue={(value) => {
              game.chunks[parseInt(chunk)].offset = value;
              setGame(game);
            }}
            valueCheck={(event) => {
              if (Number.isNaN(parseInt(event.target.value as string)))
                return 0;
              if (
                parseInt(event.target.value as string) > (limitSize ? 3 : 255)
              )
                return limitSize ? 3 : 255;
              if (parseInt(event.target.value as string) < 0) return 0;
              return parseInt(event.target.value as string);
            }}
          />
          <ActionButtons
            onBlocks={() => setCommingSoon(true)}
            onFaces={() => setFacesDialog(true)}
            onWires={() => setCommingSoon(true)}
            facesDisabled={
              chunk === "" ||
              game.chunks[parseInt(chunk)].type === Chunk.Type.Level
            }
          />
        </div>
      </Area>
      <Area className={chunk === "" ? "hidden" : undefined}>
        <label className="flex items-center gap-2 text-sm">
          <Switch
            checked={limitSize}
            onCheckedChange={(checked) => setLimitSize(checked)}
          />
          Limit input size
        </label>
      </Area>
      <Area className={chunk !== "" ? undefined : "hidden"}>
        <div className="text-left">
          <Select value={childChunk} onValueChange={handleChangeChild}>
            <SelectTrigger>
              <SelectValue placeholder="Child Chunk" />
            </SelectTrigger>
            <SelectContent>
              {game.chunks[parseInt(chunk)] &&
                game.chunks[parseInt(chunk)].children?.map((item, index) => (
                  <SelectItem value={String(index)} key={index}>
                    {item.offset
                      ? `Offset: ${item.offset[0]}, ${item.offset[1]}, ${item.offset[2]}`
                      : "Offset: UNKNOWN"}
                  </SelectItem>
                ))}
              <SelectItem value="NEW">
                <span className="flex items-center gap-2">
                  <Plus />
                  New Child
                </span>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Area>
      <Area className={childChunk !== "" ? undefined : "hidden"}>
        <div className="flex flex-row flex-wrap items-center gap-2">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              if (isNaN(parseInt(chunk))) return;
              const children = game.chunks[parseInt(chunk)].children;
              if (children) delete children[parseInt(childChunk)];
              setChildChunk("");
              setGame(game);
            }}
          >
            <Trash2 />
            Delete Child
          </Button>
          <OffsetInput
            label="Offset"
            value={
              childChunk !== ""
                ? (game.chunks[parseInt(chunk)].children ?? [])[
                    parseInt(childChunk)
                  ].offset ?? [0, 0, 0]
                : [0, 0, 0]
            }
            setValue={(value) => {
              (game.chunks[parseInt(chunk)].children ?? [])[
                parseInt(childChunk)
              ].offset = value;
              setGame(game);
            }}
            valueCheck={(event) => {
              if (Number.isNaN(parseInt(event.target.value as string)))
                return 0;
              if (
                parseInt(event.target.value as string) > (limitSize ? 3 : 255)
              )
                return limitSize ? 3 : 255;
              if (parseInt(event.target.value as string) < 0) return 0;
              return parseInt(event.target.value as string);
            }}
          />
          <ActionButtons
            onBlocks={() => setCommingSoon(true)}
            onFaces={() => setChildFacesDialog(true)}
            onWires={() => setCommingSoon(true)}
            facesDisabled={
              chunk === "" ||
              game.chunks[parseInt(chunk)].type === Chunk.Type.Level
            }
          />
        </div>
      </Area>
    </div>
  );
}

export default ChunksTab;