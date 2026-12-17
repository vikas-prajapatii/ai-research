import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  workspaceSchema,
  chatSchema,
  apiError,
} from "@/pages/research/researchHelpers";
export function CreateDialog({ kind, onClose, onCreate }) {
  const workspace = kind === "workspace";
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(workspace ? workspaceSchema : chatSchema),
    defaultValues: workspace
      ? { name: "", description: "", color: "#8b5cf6" }
      : { title: "" },
  });
  async function submit(values) {
    try {
      await onCreate(values);
      onClose();
    } catch (error) {
      setError("root", { message: apiError(error) });
    }
  }
  const field = workspace ? "name" : "title";
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isSubmitting) onClose();
      }}
    >
      <DialogContent
        className={"research-dialog [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed [&_button:disabled]:opacity-[0.5] [&_input:focus-visible]:[outline:2px_solid_#b699ff] [&_input:focus-visible]:outline-offset-[3px] [&_textarea:focus-visible]:[outline:2px_solid_#b699ff] [&_textarea:focus-visible]:outline-offset-[3px] [&_button:focus-visible]:[outline:2px_solid_#b699ff] [&_button:focus-visible]:outline-offset-[3px] bg-[#111827]! text-[#edf1fa]! [border:1px_solid_#2c3750]! rounded-[16px]! p-[28px]! max-w-[480px]! shadow-[0_25px_100px_#0007]! [color-scheme:dark] [font-family:\"DM_Sans\",_Arial,_sans-serif] [&_[data-slot=dialog-title]]:text-[23px] [&_[data-slot=dialog-title]]:font-medium [&_[data-slot=dialog-title]]:tracking-[-0.6px] [&_[data-slot=dialog-title]]:leading-[1.25] [&_[data-slot=dialog-title]]:pr-[16px] [&_[data-slot=dialog-description]]:text-[#96a4bf] [&_[data-slot=dialog-description]]:text-[12px] [&_[data-slot=dialog-description]]:leading-[1.9] [&_[data-slot=dialog-description]]:mt-[10px] [&_[data-slot=dialog-close]]:[background:transparent] [&_[data-slot=dialog-close]]:[border:0] [&_[data-slot=dialog-close]]:text-[#a0abc0] [&_[data-slot=dialog-close]]:cursor-pointer [&_.muted]:text-[#8898b3] [&_.muted]:text-[10px] max-[760px]:max-w-[calc(100%_-_32px)]! max-[760px]:p-[24px]! max-[760px]:[&_[data-slot=dialog-title]]:text-[22px] [&_[data-slot=button]]:appearance-none [&_[data-slot=button]]:[border:1px_solid_transparent] [&_[data-slot=button]]:[background:transparent] [&_[data-slot=button]]:text-[#b8c4da] [&_[data-slot=button]]:shadow-[none] [&_[data-slot=button][data-variant=default]]:bg-[#8b5cf6] [&_[data-slot=button][data-variant=default]]:text-[#fff] [&_[data-slot=button][data-variant=outline]]:bg-[#101725] [&_[data-slot=button][data-variant=outline]]:[border-color:#303d57] [&_[data-slot=button][data-variant=outline]]:text-[#c7d1e6] [&_[data-slot=button][data-variant=secondary]]:bg-[#25243c] [&_[data-slot=button][data-variant=secondary]]:text-[#d8c6fb] [&_[data-slot=button]:hover:not(:disabled)]:[filter:brightness(1.12)]"}
        onInteractOutside={(event) => {
          if (isSubmitting) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {workspace
              ? "A home for your next idea."
              : "Start a new conversation."}
          </DialogTitle>
          <DialogDescription>
            {workspace
              ? "Keep related papers and conversations together."
              : "Give your research conversation a name. You can add PDFs inside the chat."}
          </DialogDescription>
        </DialogHeader>
        <form
          className={"research-form grid gap-[19px] mt-[9px] [&_>_div_>_label]:text-[12px] [&_>_div_>_label]:text-[#c9d2e4] [&_>_div_>_label]:mb-[8px] [&_input]:text-[#edf1fa] [&_input]:bg-[#0b111e] [&_input]:[border:1px_solid_#29354c] [&_input]:rounded-[7px] [&_input]:w-full [&_input]:text-[13px] [&_input]:p-[10px_12px] [&_input]:shadow-[none] [&_input]:min-h-[42px] [&_textarea]:text-[#edf1fa] [&_textarea]:bg-[#0b111e] [&_textarea]:[border:1px_solid_#29354c] [&_textarea]:rounded-[7px] [&_textarea]:w-full [&_textarea]:text-[13px] [&_textarea]:p-[10px_12px] [&_textarea]:shadow-[none] [&_textarea]:min-h-[95px] [&_textarea]:resize-y [&_input[aria-invalid=true]]:[border-color:#fb7185] [&_.field-error]:mt-[6px] [&_.color-field]:flex [&_.color-field]:items-center [&_.color-field]:justify-between [&_.color-field_label]:m-0 [&_input[type=color]]:h-[35px] [&_input[type=color]]:min-h-[35px] [&_input[type=color]]:w-[50px] [&_input[type=color]]:p-[5px] max-[760px]:[&_input]:text-[16px] max-[760px]:[&_textarea]:text-[16px]"}
          noValidate
          onSubmit={handleSubmit(submit)}
        >
          <div>
            <Label htmlFor="item-name">
              {workspace ? "Workspace name" : "Chat title"}
            </Label>
            <Input
              id="item-name"
              autoFocus
              {...register(field)}
              maxLength={workspace ? 120 : 200}
              disabled={isSubmitting}
              aria-invalid={!!errors[field]}
              aria-describedby={errors[field] ? "item-error" : undefined}
            />
            {errors[field] && (
              <p className={"field-error text-[#fda4af] text-[11px] leading-[1.5]"} id="item-error">
                {errors[field].message}
              </p>
            )}
          </div>
          {workspace && (
            <>
              <div>
                <Label htmlFor="workspace-description">
                  Description <span className="muted">(optional)</span>
                </Label>
                <Textarea
                  id="workspace-description"
                  {...register("description")}
                  maxLength={500}
                  disabled={isSubmitting}
                />
                {errors.description && (
                  <p className={"field-error text-[#fda4af] text-[11px] leading-[1.5]"}>{errors.description.message}</p>
                )}
              </div>
              <div className="color-field">
                <Label htmlFor="workspace-color">Workspace color</Label>
                <Input
                  id="workspace-color"
                  type="color"
                  {...register("color")}
                  disabled={isSubmitting}
                />
              </div>
            </>
          )}
          <div aria-live="polite">
            {errors.root && (
              <p className={"research-error flex gap-[9px] items-start bg-[#fb71850b] [border:1px_solid_#fb718526] text-[#e9a0ad] p-[12px] rounded-[8px] text-[11px] leading-[1.8] [overflow-wrap:anywhere] [&_>_svg]:shrink-0 [&_>_svg]:mt-[3px] [&_button]:text-[#e9bbc4] [&_button]:text-[10px] [&_button]:h-[28px] [&_button]:p-[3px_8px] [&_button]:mt-[5px]"} role="alert">
                {errors.root.message}
              </p>
            )}
          </div>
          <div className={"dialog-actions flex [justify-content:end] gap-[10px] mt-[5px] [&_>_button]:text-[12px]"}>
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Plus size={16} />
              )}{" "}
              {isSubmitting
                ? "Creating…"
                : workspace
                  ? "Create workspace"
                  : "Create chat"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
