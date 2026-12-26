"use strict";
// Chat Deva Feature Methods
// Copyright ©2000-2026 Quinn Arjuna Michaels; All rights reserved.
// Owner Signature Required For Lawful Use.
// Distributed under VLA:27551750976737058274 LICENSE.md
// Tuesday, July 21, 2026 - 5:49:05 PM PST

export const methods = {
	/**************
	method: chat
	params: packet
	describe: send a chat to oepnai
	***************/
	async chat(packet) {
		this.context('chat', `${this.vars.provider}:${packet.q.agent.profile.name}`);
		this.action('method', `chat:${this.vars.provider}`);
	
		return new Promise(async (resolve, reject) => {
			if (!packet) return (`chat: ${this._messages.nopacket}`);
			const {params} = packet.q.meta;
	
			packet.q.agent = this.agent();
			const data = {};
	
			const chat = await this.func.chat(packet);
				data.chat = chat;

			const response = [
				`${this.box.begin}:${this.vars.provider}:${chat.id.uid}`,
				this.utils.parse(chat.text),
				'---',
				'## Metadata',
				`uid: ${chat.id.uid}`,
				`chatid: ${chat.chatid}`,
				`model: ${chat.model}`,
				`tokens: ${chat.usage.total_tokens}`,
				`date: ${chat.id.date}`,
				`time: ${chat.id.time}`,
				`sha256: ${this.hash(chat.text, 'sha256')}`,
				`copyright: ${chat.id.copyright}`,
				`${this.box.end}:${this.vars.provider}:${chat.id.uid}`,
			];

			if (params[1]) {
				this.prompt('should be getting audio');
				const audio_params = {
					id: packet.q.id,
					text: chat.text,
					meta: {
						params: [...packet.q.meta.params],					
					}
				}
				// set up the audio file to include.
				const audio = await this.func.speech(audio_params);
				data.audio = audio;
				
				console.log(audio);
				
				response.push(`${this.box.begin}:audio:${packet.q.id.uid}`);
				response.push(`audio[tts]:${audio.url}`);
				response.push(`url: ${audio.url}`);
				response.push(`${this.box.begin}:audio:${packet.q.id.uid}`);
			}
			this.state('parse', `chat:${this.vars.provider}`);
			const feecting = await this.question(`${this.askChr}feecting parse ${response.join('\n')}`);

			this.state('set', `chat:data:feecting:${packet.id.uid}`);
			data.feecting = feecting.a.data;

			this.action('resolve', `chat:${this.vars.provider}`);
			this.state('valid', `chat:${this.vars.provider}`);
			this.intent('good', `chat:${this.vars.provider}`);
			return resolve({
				text:feecting.a.text,
				html: feecting.a.html,
				data,
			});
			console.log('chat error', err);
			this.action('reject', `chat:${this.vars.provider}`);
			this.state('invalid', `chat:${this.vars.provider}`);
			this.intent('bad', `chat:${this.vars.provider}`);
			return this.err(err, packet, reject);
		});
	},
	
	/**************
	method: relay
	params: packet
	describe: send a relay to oepnai without a formatted return.
	***************/
	relay(packet) {
		const {id,q} = packet;
		const { meta, text } = q;
		const role = meta.params[1] || false;
		const data = {};
		return new Promise((resolve, reject) => {
			if (!packet) return resolve(`relay: ${this._messages.nopacket}`);
			if (!text) return resolve(this._messages.notext);
	
			this.context('relay', `chat:${id.uid}`);
			this.action('method', `relay:${id.uid}`);
	
			this.func.chat(packet).then(chat => {
				data.parsed = this.utils.parse(chat.text);
				data.chat = chat;
				this.action('resolve', `relay:${id.uid}`);
				this.state('valid', `relay:${id.uid}`);
				this.intent('good', `relay:${id.uid}`);
	
				return resolve({
					text: this.utils.parse(chat.text),
					html: false,
					data,
				});
			}).catch(err => {
				this.action('reject', `relay:${id.uid}`);
				this.state('invalid', `relay:${id.uid}`);
				this.intent('bad', `relay:${id.uid}`);
				return this.err(err, packet, reject);
			})
		});
	},
	
	/**************
	func: response
	params: packet
	describe: return the last response to the caller.
	***************/
	response(packet) {
		this.context('response');
		return Promise.resolve({text:this.vars.response.text});
	},
	
	/**************
	func: speech
	params: packet
	describe: transcribe text to voice
	***************/
	speech(packet) {
		const agent = this.agent();
		const data = {};
		return new Promise((resolve, reject) => {
			if (!packet) return resolve(`voice: ${this._messages.nopacket}`);
			if (!packet.q.text) return resolve(`voice: ${this._messages.notext}`);
	
			this.action('method', `voice:${packet.id.uid}`);
	
			this.func.speech(packet.q).then(voice => {
				data.voice = voice;
				const text = [
					`::begin:audio:${packet.id.uid}`,
					`audio[tts]:${voice.url}`,
					`url: ${voice.url}`,
					`::end:audio:${packet.id.uid}`,
				].join('\n');
				this.state('parse', `speech:${packet.id.uid}`);
				return this.question(`${this.askChr}feecting parse ${text}`);
			}).then(feecting => {
				data.feecting = feecting.a.data;
				this.state('resolve', 'voice');
				return resolve({
					text: feecting.a.text,
					html: feecting.a.html,
					data,
				})
			}).catch(err => {
				this.context('error', this.vars.messages.error_speech)
				return this.error(err, packet, reject);
			});
		});
	},
	
	/**************
	method: images
	params: packet
	describe: get an image from oepn ai
	***************/
	image(packet) {
		this.context('image');
		const data = {};
		return new Promise((resolve, reject) => {
			this.func.image(packet.q).then(image => {
				data.image = image;
				const text = [
					`::begin:image:${packet.id}`,
					`image:${image.url}`,
					`url: ${image.url}`,
					``,
					`${image.prompt}`,
					`::end:image:${image.hash}`,
				].join('\n');
				return this.question(`${this.askChr}feecting parse ${text}`);
			}).then(feecting => {
				data.feecting = feecting.a.data;
				return resolve({
					text: feecting.a.text,
					html: feecting.a.html,
					data,
				})
			}).catch(err => {
				this.context('error', this.vars.messages.error_image)
				return this.error(err, packet, reject);
			})
		});
	},
	
	/**************
	method: topic
	params: packet
	describe: set the global topic for the conversation.
	***************/
	topic(packet) {
		this.context('topic', this.trimWords(packet.q.text, 3));
		return new Promise((resolve, reject) => {
			if (!packet.q.text) return resolve({text:this.vars.topic});
			this.vars.topic = packet.q.text;
			const topic = `topic: ${this.vars.topic}`;
			this.question(`${this.askChr}feecting parse ${topic}`).then(parsed => {
				return resolve({
					text: parsed.a.text,
					html: parsed.a.html,
					data: parsed.a.data
				})
			}).catch(err => {
				return this.error(packet, err, reject);
			});
		});
	},
	
	/**************
	method: location
	params: packet
	describe: set the global location for the conversation
	***************/
	location(packet) {
		this.context('location', this.trimWords(packet.q.text, 3));
		return new Promise((resolve, reject) => {
			if (!packet.q.text) return resolve({text:this.vars.location});
			this.vars.location = packet.q.text;
			const location = `location: ${this.vars.location}`;
			this.question(`${this.askChr}feecting parse ${location}`).then(parsed => {
				return resolve({
					text: parsed.a.text,
					html: parsed.a.html,
					data: parsed.a.data
				})
			}).catch(err => {
				return this.error(packet, err, reject);
			});
		});
	}
	
}