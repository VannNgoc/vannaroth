import {defineCliConfig} from 'sanity/cli'

export default defineCliConfig({
  api: {
    projectId: 'cayb8bx4',
    dataset: 'production'
  },
  deployment: {
    // https://vannaroth.sanity.studio
    appId: 'futmp5fswj5pl8yzm1ts0sjd',
    /**
     * Enable auto-updates for studios.
     * Learn more at https://www.sanity.io/docs/studio/latest-version-of-sanity#k47faf43faf56
     */
    autoUpdates: true,
  },
})
