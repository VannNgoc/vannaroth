import {defineArrayMember, defineField, defineType} from 'sanity'

export const photo = defineType({
  name: 'photo',
  title: 'Photo',
  type: 'document',
  fields: [
    defineField({
      name: 'image',
      title: 'Photo',
      type: 'image',
      description: 'The date and camera settings are read from the file.',
      options: {
        // Applied at upload. Location is left out on purpose: anyone can query this dataset.
        metadata: ['lqip', 'exif', 'image'],
      },
      validation: (rule) => rule.required().assetRequired(),
    }),
    defineField({
      name: 'title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      type: 'slug',
      description: 'Used in the link to this photo. Click Generate.',
      options: {source: 'title'},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'alt',
      title: 'Description',
      type: 'string',
      description: 'What the photo shows, for people using a screen reader.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'place',
      type: 'string',
      description: 'For example: Porto, Portugal',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'tags',
      type: 'array',
      of: [defineArrayMember({type: 'string'})],
      description: 'These become the gallery filters. For example: Japan, National Parks',
      options: {layout: 'tags'},
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: 'date',
      title: 'Date taken',
      type: 'date',
      description: 'Only needed if the file has the wrong date or none, such as a film scan.',
    }),
    defineField({
      name: 'camera',
      type: 'string',
      description: 'Only needed if the file has the wrong camera or none, such as a film scan.',
    }),
  ],
  preview: {
    select: {title: 'title', subtitle: 'place', media: 'image'},
  },
})
