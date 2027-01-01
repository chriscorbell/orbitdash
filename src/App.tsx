import { Alert, Button, Skeleton, ThemePicker } from "@chriscorbell/motif";
import { Check, FolderPlus, LayoutGrid, Pencil, Plus, X } from "lucide-react";
import { lazy, startTransition, Suspense, useEffect, useState } from "react";
import type { Category, Layout, Link } from "../shared/types.ts";
import { api, ApiError } from "./api.ts";
import { Board } from "./components/Board.tsx";
import { applyLayout, layoutOf, moveCategory, sameLayout } from "./lib/board.ts";
import { useBoard } from "./useBoard.ts";

// Edit mode and the dialogs load on first use, so the startpage itself stays small. Edit mode
// starts loading when the pointer or focus reaches its button, so the click rarely waits.
const loadEditBoard = () => import("./components/EditBoard.tsx");
const EditBoard = lazy(loadEditBoard);
const LinkDialog = lazy(() =>
  import("./components/LinkDialog.tsx").then((module) => ({ default: module.LinkDialog }))
);
const CategoryNameDialog = lazy(() =>
  import("./components/CategoryDialogs.tsx").then((module) => ({
    default: module.CategoryNameDialog,
  }))
);
const DeleteCategoryDialog = lazy(() =>
  import("./components/CategoryDialogs.tsx").then((module) => ({
    default: module.DeleteCategoryDialog,
  }))
);

type DialogState =
  | { kind: "link"; link: Link | null; category?: string }
  | { kind: "category"; category: Category | null }
  | { kind: "delete-category"; category: Category };

export function App() {
  const { board, error, setBoard, reload } = useBoard();
  const [editing, setEditingState] = useState(false);
  // True until the first mode switch; the board's entrance animation only plays while it is.
  const [intro, setIntro] = useState(true);
  const [dialog, setDialog] = useState<DialogState | null>(null);

  function setEditing(next: boolean) {
    // A transition keeps the current mode on screen until edit mode's code has loaded, so the
    // toolbar and the board switch together.
    startTransition(() => {
      setIntro(false);
      setEditingState(next);
    });
  }
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  async function arrange(layout: Layout | null) {
    if (!board || !layout || sameLayout(layout, layoutOf(board))) return;
    setBoard(applyLayout(board, layout));
    try {
      setBoard(await api.arrange(layout));
    } catch (caught) {
      setNotice(caught instanceof ApiError ? caught.message : "The new order couldn't be saved.");
      void reload();
    }
  }

  function startAdding() {
    setEditing(true);
    setDialog({ kind: "link", link: null });
  }

  // A delayed exit must not dismiss a dialog opened by the next click.
  const closeDialog = () => setDialog((current) => (current === dialog ? null : current));
  const isEmpty = board !== null && board.links.length === 0 && board.categories.length === 0;

  return (
    <div className="page">
      <header className="topbar">
        <span className="brand">
          <img src="/orbitdash.svg" alt="" width={20} height={22} />
          orbitdash
        </span>
        <div className="commands">
          <ThemePicker />
          {board && !isEmpty && (
            <div className="toolbar" key={editing ? "editing" : "viewing"}>
              {editing ? (
                <>
                  <Button
                    type="button"
                    className="button"
                    variant="secondary"
                    aria-label="Add a link"
                    onClick={() => setDialog({ kind: "link", link: null })}
                  >
                    <Plus aria-hidden="true" />
                    <span className="label">Link</span>
                  </Button>
                  <Button
                    type="button"
                    className="button"
                    variant="secondary"
                    aria-label="Add a category"
                    onClick={() => setDialog({ kind: "category", category: null })}
                  >
                    <FolderPlus aria-hidden="true" />
                    <span className="label">Category</span>
                  </Button>
                  <Button
                    type="button"
                    className="button"
                    variant="primary"
                    onClick={() => setEditing(false)}
                  >
                    <Check aria-hidden="true" />
                    Done
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  className="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Edit the board"
                  title="Edit the board"
                  onPointerEnter={() => void loadEditBoard()}
                  onFocus={() => void loadEditBoard()}
                  onClick={() => setEditing(true)}
                >
                  <Pencil aria-hidden="true" />
                </Button>
              )}
            </div>
          )}
        </div>
      </header>

      {notice && (
        <div className="notice" role="status">
          <span>{notice}</span>
          <Button
            type="button"
            className="button"
            variant="ghost"
            size="icon"
            aria-label="Dismiss"
            onClick={() => setNotice(null)}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      )}

      <main data-intro={intro || undefined}>
        {/* Always mounted, so switching modes in a transition keeps the current board up while
            edit mode loads instead of showing a fallback. */}
        <Suspense fallback={null}>
          {!board ? (
            error ? (
              <Alert className="board-error">
                <p>The board couldn't be loaded. {error}</p>
                <Button
                  type="button"
                  className="button"
                  variant="secondary"
                  onClick={() => void reload()}
                >
                  Try again
                </Button>
              </Alert>
            ) : (
              <div className="board-loading" role="status" aria-label="Loading board">
                <Skeleton />
                <Skeleton />
                <Skeleton />
              </div>
            )
          ) : isEmpty ? (
            <div className="empty">
              <span className="empty-icon" aria-hidden="true">
                <LayoutGrid />
              </span>
              <p className="empty-title">No links yet</p>
              <Button type="button" className="button" variant="primary" onClick={startAdding}>
                <Plus aria-hidden="true" />
                Add a link
              </Button>
            </div>
          ) : editing ? (
            <EditBoard
              board={board}
              onArrange={(layout) => void arrange(layout)}
              onMoveCategory={(id, offset) => void arrange(moveCategory(board, id, offset))}
              onEditLink={(link) => setDialog({ kind: "link", link })}
              onAddLink={(category) => setDialog({ kind: "link", link: null, category })}
              onRenameCategory={(category) => setDialog({ kind: "category", category })}
              onDeleteCategory={(category) => setDialog({ kind: "delete-category", category })}
            />
          ) : (
            <Board board={board} />
          )}
        </Suspense>
      </main>

      <Suspense fallback={null}>
        {board && dialog?.kind === "link" && (
          <LinkDialog
            key={dialog.link?.id ?? "new"}
            link={dialog.link}
            category={dialog.category}
            categories={board.categories}
            onSaved={setBoard}
            onClose={closeDialog}
          />
        )}
        {dialog?.kind === "category" && (
          <CategoryNameDialog category={dialog.category} onSaved={setBoard} onClose={closeDialog} />
        )}
        {board && dialog?.kind === "delete-category" && (
          <DeleteCategoryDialog
            category={dialog.category}
            linkCount={board.links.filter((link) => link.categoryId === dialog.category.id).length}
            onSaved={setBoard}
            onClose={closeDialog}
          />
        )}
      </Suspense>
    </div>
  );
}
