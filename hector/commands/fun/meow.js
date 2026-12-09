const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["meow"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "meow" })
}];
