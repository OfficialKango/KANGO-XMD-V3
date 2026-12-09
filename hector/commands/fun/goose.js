const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["goose"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "goose" })
}];
