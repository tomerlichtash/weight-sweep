<script setup>
import { ref } from 'vue';
import { vSweep } from 'weight-sweep/vue';

const name = ref('Ada');
const shown = ref(true);

// Your own motion and pointer shape: how far a letter is from rest (0) to peak (1).
const wave = ({ index }, ms) => 0.5 + 0.5 * Math.sin(ms / 400 - index / 3);
const lens = (distance, reach) => (distance < reach / 2 ? 1 : 0);
</script>

<template>
  <h1 id="default" v-sweep>The weight moves, <a href="#">the line</a> stays</h1>
  <h2 id="pass" v-sweep="{ wave: 'pass' }">There and back again</h2>
  <h2 id="aura" v-sweep="{ lens: 'aura' }">A ring around the pointer</h2>
  <h2 id="own" v-sweep="{ wave, lens }">A wave and a lens of your own</h2>
  <label>Name <input id="name" v-model="name" /></label>
  <button id="toggle" @click="shown = !shown">Toggle</button>
  <h2 v-if="shown" id="live" v-sweep>Hello {{ name }}!</h2>
</template>
