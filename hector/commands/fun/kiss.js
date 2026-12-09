const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["kiss"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "kiss" })
}];
