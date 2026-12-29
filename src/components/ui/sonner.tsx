import { Toaster as Sonner } from "sonner"

const Toaster = (props: React.ComponentProps<typeof Sonner>) => (
  <Sonner
    theme="dark"
    position="bottom-center"
    offset={{ bottom: "calc(6rem + env(safe-area-inset-bottom))" }}
    mobileOffset={{ bottom: "calc(6rem + env(safe-area-inset-bottom))" }}
    toastOptions={{
      style: { background: "rgb(44 44 46 / .92)", backdropFilter: "blur(20px)", color: "var(--foreground)", border: "0.5px solid rgb(255 255 255 / .16)", borderRadius: 20, fontSize: 15 },
      actionButtonStyle: { background: "transparent", color: "var(--primary)", fontSize: 15, fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 3, height: 32 },
    }}
    {...props}
  />
)

export { Toaster }
