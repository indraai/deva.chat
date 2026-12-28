"use strict";
// Chat Deva
// Copyright ©2000-2026 Quinn Arjuna Michaels; All rights reserved.
// Owner Signature Required For Lawful Use.
// Distributed under VLA:27551750976737058274 LICENSE.md
// Tuesday, July 21, 2026 - 5:49:05 PM PST

import Deva from '@indra.ai/deva';
import { OpenAI } from 'openai';
import pkg from './package.json' with {type:'json'};
const {agent,vars} = pkg.data;

import {methods} from './methods/index.js';
import {func} from './func/index.js';

// set the __dirname
import querystring from 'node:querystring';
import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';    
const __dirname = dirname(fileURLToPath(import.meta.url));

const info = {
  id: pkg.id,
  name: pkg.name,
  describe: pkg.description,
  version: pkg.version,
  url: pkg.homepage,
  dir: __dirname,
  git: pkg.repository.url,
  bugs: pkg.bugs.url,
  author: pkg.author,
  license: pkg.license,
  VLA: pkg.VLA,
  copyright: pkg.copyright,
};
const ChatDeva = new Deva({
  info,
  agent,
  vars,
  utils: {
    translate(input) {return input.trim();},
    parse(input) {
      // parse response to input p line items for feecting.
      return input.split('\n\n').map(p => {
        const beginNum = /^\d/.test(p);
        const valid = p.length && p !== '\n' && !beginNum ? true : false;
        return  valid ? `p: ${p}` : p;
      }).join('\n\n');
    },
    process(input) {return input.trim();
    },
  },
  listeners: {
    // Listener to set the location marker for the chat.
    // Used when other entities are relaying through Chat Deva.
    'chat:location'(packet) {
      this.vars.location = packet.data;
    },
    // Listener to set the chat topic for outside entities.
    'chat:topic'(packet) {
      this.vars.topic = packet.data;
    },
  },
  modules: {
    openai: false,
  },
  func,
  methods,
  async onReady(data, resolve) {
    const {VLA} = this.info();
    // Get personal settings from Services Feature
    const {personal} = this.services();

    // set the state and chat vars
    this.state('set', `onReady:vars:${data.id.uid}`);
    this.vars.chat.options = personal.options;
    this.vars.chat.tools = personal.tools;
    this.vars.chat.models = personal.models;
    
    // Setup the chatgpt api connections from the personal keys
    this.state('loop', `onReady:keys:${data.id.uid}`); // set state loop
    for (const x in personal.keys) {
      this.modules[x] = new OpenAI(personal.keys[x]);
      this.prompt(`• ${x}`);
    }

    this.prompt(`${this.vars.messages.ready} > VLA:${VLA.uid}`);
    this.action('resolve', `onReady:${data.id.uid}`);
    
    return resolve(data);
  },
  onFinish(data, resolve) {
    return this.complete(data, resolve);
  },
  onError(err) {
    this.prompt(this.vars.messages.error);
    console.log(err);
  }
});
export default ChatDeva
