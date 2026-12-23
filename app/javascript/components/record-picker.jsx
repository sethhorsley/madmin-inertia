import React, { useEffect, useState } from "react"
import { Check, X } from "lucide-react"
import { RESET, SIZING } from "@/components/command-palette"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { buttonClass, inputClass } from "@/lib/ui"

const REMOVE = "shrink-0 rounded-sm opacity-60 hover:opacity-100 focus-visible:outline-2"

// Picks associated records by searching their Madmin index (`field.lookup`, which answers JSON with {id, name}).
// One record closes the dialog when chosen; several (has_many, id arrays) toggle and stay open.
// field.options holds the labels of the records already selected.
export default function RecordPicker({ field, value, onChange, id, error: invalid }) {
  const multiple = field.type === "has_many"
  const selected = multiple ? value || [] : value ? [value] : []
  const [labels, setLabels] = useState(() => Object.fromEntries((field.options || []).map((option) => [option.value, option.label])))
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [records, setRecords] = useState([])
  const [status, setStatus] = useState("Searching…")
  const term = query.trim()

  useEffect(() => {
    if (!open) return
    setRecords([])
    setStatus("Searching…")
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const url = new URL(field.lookup, window.location.origin)
        url.searchParams.set("q", term)
        const response = await fetch(url, { headers: { Accept: "application/json" }, signal: controller.signal })
        if (!response.ok) throw new Error(`Lookup failed: ${response.status}`)
        // Polymorphic fields submit GlobalIDs; the search returns ids.
        setRecords((await response.json()).map((record) => ({ id: record.id, label: record.name || `#${record.id}`, value: `${field.lookup_global_id || ""}${record.id}` })))
        setStatus("No results.")
      } catch (failure) {
        if (failure.name !== "AbortError") setStatus("Could not load records.")
      }
    }, term ? 300 : 0)
    return () => { clearTimeout(timer); controller.abort() }
  }, [open, term, field.lookup, field.lookup_global_id])

  const toggleOpen = (next) => { setOpen(next); if (!next) setQuery("") }
  const remove = (item) => onChange(multiple ? selected.filter((other) => other !== item) : "")
  function choose(record) {
    setLabels((current) => ({ ...current, [record.value]: record.label }))
    if (!multiple) { onChange(record.value); toggleOpen(false) }
    else if (selected.includes(record.value)) remove(record.value)
    else onChange([...selected, record.value])
  }
  const label = (item) => labels[item] || `#${item}`
  const trigger = { id, type: "button", onClick: () => toggleOpen(true), "aria-haspopup": "dialog", "aria-invalid": !!invalid, "aria-describedby": invalid ? `${id}-error` : undefined }

  return <>
    {multiple ? <div className="space-y-2">
      {selected.length > 0 && <ul className="flex flex-wrap gap-2">
        {selected.map((item) => <li key={item} className="inline-flex max-w-full items-center gap-2 rounded-md border border-neutral-300 px-2 py-1 text-sm dark:border-neutral-700">
          <span className="truncate">{label(item)}</span>
          <button type="button" onClick={() => remove(item)} aria-label={`Remove ${label(item)}`} className={REMOVE}><X className="size-4" /></button>
        </li>)}
      </ul>}
      <button {...trigger} className={buttonClass}>Add…</button>
    </div> : <div className="flex items-center gap-2">
      <button {...trigger} aria-label={`${field.label}: ${value ? label(value) : "choose an option"}`} className={`${inputClass} truncate text-left`}>{value ? label(value) : <span className="text-neutral-500">Choose an option</span>}</button>
      {value && !field.required && <button type="button" onClick={() => remove(value)} aria-label={`Clear ${field.label}`} className={REMOVE}><X className="size-4" /></button>}
    </div>}
    <Dialog open={open} onOpenChange={toggleOpen}>
      <DialogContent className="overflow-hidden p-0" showCloseButton={false}>
        <DialogHeader className="sr-only"><DialogTitle>{field.label}</DialogTitle><DialogDescription>Search and choose {multiple ? "one or more records" : "a record"}</DialogDescription></DialogHeader>
        <Command shouldFilter={false} className={SIZING}>
          <CommandInput className={RESET} placeholder={`Search ${field.label}…`} value={query} onValueChange={setQuery} />
          <CommandList>
            <CommandEmpty>{status}</CommandEmpty>
            {records.length > 0 && <CommandGroup>
              {/* Keep focus in the search box when a record is clicked, so the next search can be typed. */}
              {records.map((record) => <CommandItem key={record.value} value={record.value} onMouseDown={(event) => event.preventDefault()} onSelect={() => choose(record)}>
                <Check className={selected.includes(record.value) ? "" : "invisible"} />
                <span className="truncate">{record.label}</span>
                <span className="ml-auto text-xs text-muted-foreground">#{record.id}</span>
                {selected.includes(record.value) && <span className="sr-only">Selected</span>}
              </CommandItem>)}
            </CommandGroup>}
          </CommandList>
        </Command>
        {multiple && <div className="flex justify-end border-t p-2"><button type="button" onClick={() => toggleOpen(false)} className={buttonClass}>Done</button></div>}
      </DialogContent>
    </Dialog>
  </>
}
