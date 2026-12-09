const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["foxgirl"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "foxgirl" })
}];
