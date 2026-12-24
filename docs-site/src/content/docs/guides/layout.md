---
title: Arrange the parts
description: Put each part of the viewer where you want it, even outside your React tree.
---

`RxPdfViewer` loads the document and holds all the state, but renders **nothing
of its own except its children**. Every piece of the viewer is a *slot* you
place in your own markup. Slots talk to the provider through React context, so
you never thread props through your layout.

```tsx
<RxPdfViewer workerSrc={workerSrc} documentSrc="/report.pdf">
  <MyAppHeader>
    <RxPdfViewer.PageControls />
    <RxPdfViewer.ZoomControls />
  </MyAppHeader>

  <MySidebar>
    <RxPdfViewer.Thumbnails />
  </MySidebar>

  <MyMainArea>
    <RxPdfViewer.Pages />
  </MyMainArea>
</RxPdfViewer>
```

Nesting depth does not matter. A slot can sit inside your own components, a
modal, a collapsed drawer — anywhere below the provider.

Every slot is also a plain named export, if you prefer that to the dotted form:

```tsx
import { RxPdfViewer, Page, Toolbar, Thumbnails } from "rx-pdf-viewer";
```

[Components](/rx-pdf-viewer/reference/components/) lists every slot.

## Rendering outside React

Sometimes the place a control belongs is not part of your React tree at all — a
toolbar rendered by an older template, a third-party application shell, a
header owned by another framework. Pass that element as `container` and the
slot is rendered into it with a React portal, while staying wired to the same
viewer state:

```tsx
const [toolbarNode, setToolbarNode] = useState<HTMLElement | null>(null);

useEffect(() => {
  setToolbarNode(document.getElementById("legacy-toolbar"));
}, []);

<RxPdfViewer workerSrc={workerSrc} documentSrc="/report.pdf">
  <RxPdfViewer.Toolbar container={toolbarNode} />
  <RxPdfViewer.Page />
</RxPdfViewer>;
```

Look the node up in an effect rather than during render, so the element exists
by the time the portal needs it. `container={null}` is safe — the slot simply
renders in place, which is also what happens when you leave the prop out.
