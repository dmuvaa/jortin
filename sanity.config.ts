'use client';

import {defineConfig} from 'sanity';
import {structureTool} from 'sanity/structure';
import {visionTool} from '@sanity/vision';
import {schemaTypes} from './sanity/schemaTypes';
import {PortableTextEditorPlugins} from './sanity/plugins/portableTextPlugins';
import {apiVersion, dataset, projectId} from './sanity/env';

export default defineConfig({
  name: 'default',
  title: 'Jortin Limited',
  basePath: '/studio',
  projectId,
  dataset,
  plugins: [structureTool(), visionTool({defaultApiVersion: apiVersion})],
  schema: {
    types: schemaTypes,
  },
  form: {
    components: {
      portableText: {
        plugins: PortableTextEditorPlugins,
      },
    },
  },
});
