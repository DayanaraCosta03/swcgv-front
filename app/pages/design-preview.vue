<script setup lang="ts">
// Página TEMPORAL de verificación del design system (F3.1). Se elimina en F8.1.
import { ref } from "vue";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";

definePageMeta({ layout: false });

const swatches = [
  { name: "background", var: "--background" },
  { name: "foreground", var: "--foreground" },
  { name: "primary", var: "--primary" },
  { name: "secondary", var: "--secondary" },
  { name: "muted", var: "--muted" },
  { name: "accent", var: "--accent" },
  { name: "destructive", var: "--destructive" },
  { name: "sidebar", var: "--sidebar" },
];

const productos = [
  { nombre: "Rosal", categoria: "Flores", precio: "30.00", stock: 25 },
  { nombre: "Cactus", categoria: "Suculentas", precio: "18.50", stock: 4 },
  { nombre: "Ficus", categoria: "Interior", precio: "45.00", stock: 12 },
];

const nombre = ref("");
</script>

<template>
  <div class="min-h-screen bg-background text-foreground">
    <div class="mx-auto max-w-5xl space-y-10 p-8">
      <header>
        <h1 class="text-2xl font-medium">Design system — Vivero</h1>
        <p class="text-muted-foreground">
          Verificación de F3.1: tokens del Figma sobre shadcn-vue.
        </p>
      </header>

      <!-- Paleta -->
      <section class="space-y-3">
        <h2 class="text-xl font-medium">Paleta (tokens del Figma)</h2>
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div
            v-for="s in swatches"
            :key="s.name"
            class="overflow-hidden rounded-lg border"
          >
            <div class="h-16" :style="{ background: `var(${s.var})` }" />
            <div class="px-2 py-1 text-xs">
              <div class="font-medium">{{ s.name }}</div>
              <div class="text-muted-foreground">{{ s.var }}</div>
            </div>
          </div>
        </div>
      </section>

      <!-- Botones -->
      <section class="space-y-3">
        <h2 class="text-xl font-medium">Botones</h2>
        <div class="flex flex-wrap items-center gap-3">
          <Button>Primario</Button>
          <Button variant="secondary">Secundario</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructivo</Button>
          <Button variant="link">Link</Button>
          <Button size="sm">Pequeño</Button>
          <Button size="lg">Grande</Button>
        </div>
      </section>

      <!-- Inputs + Card -->
      <section class="grid gap-6 md:grid-cols-2">
        <div class="space-y-3">
          <h2 class="text-xl font-medium">Formulario</h2>
          <div class="space-y-2">
            <Label for="nombre">Nombre del producto</Label>
            <Input id="nombre" v-model="nombre" placeholder="Ej. Rosal rojo" />
          </div>
          <div class="space-y-2">
            <Label for="precio">Precio</Label>
            <Input id="precio" type="number" placeholder="0.00" />
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Tarjeta</CardTitle>
            <CardDescription>Componente Card con el tema aplicado.</CardDescription>
          </CardHeader>
          <CardContent>
            <p class="text-sm">
              Fondo crema, verde primario y radios del Figma. Escrito "{{ nombre || "…" }}".
            </p>
          </CardContent>
          <CardFooter class="gap-2">
            <Dialog>
              <DialogTrigger as-child>
                <Button>Abrir diálogo</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Diálogo de ejemplo</DialogTitle>
                  <DialogDescription>
                    Modal accesible (Reka UI) con el tema del vivero.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <DialogClose as-child>
                    <Button variant="outline">Cerrar</Button>
                  </DialogClose>
                  <Button>Confirmar</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </CardFooter>
        </Card>
      </section>

      <!-- Tabla -->
      <section class="space-y-3">
        <h2 class="text-xl font-medium">Tabla</h2>
        <div class="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead>Categoría</TableHead>
                <TableHead class="text-right">Precio</TableHead>
                <TableHead class="text-right">Stock</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="p in productos" :key="p.nombre">
                <TableCell class="font-medium">{{ p.nombre }}</TableCell>
                <TableCell>{{ p.categoria }}</TableCell>
                <TableCell class="text-right">S/ {{ p.precio }}</TableCell>
                <TableCell class="text-right">{{ p.stock }}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </section>

      <!-- Sidebar swatch -->
      <section class="space-y-3">
        <h2 class="text-xl font-medium">Sidebar (color del Figma)</h2>
        <div
          class="flex items-center gap-3 rounded-lg p-4"
          style="background: var(--sidebar); color: var(--sidebar-foreground)"
        >
          <span class="text-lg font-black tracking-wide">VIVERO LA HUERTA</span>
          <span class="rounded-md bg-[var(--sidebar-primary)] px-3 py-1 text-sm">
            Inventario
          </span>
        </div>
      </section>
    </div>
  </div>
</template>
