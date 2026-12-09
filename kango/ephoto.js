const axios = require('axios');
const FormData = require('form-data');
const cheerio = require('cheerio');

async function ephoto(url, text) {
  const form = new FormData();
  const page = await axios.get(url, {
    headers: {
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/105.0.0.0 Safari/537.36',
    },
  });
  const $ = cheerio.load(page.data);
  const token = $('input[name=token]').val();
  const buildServer = $('input[name=build_server]').val();
  const buildServerId = $('input[name=build_server_id]').val();

  form.append('text[]', text);
  form.append('token', token);
  form.append('build_server', buildServer);
  form.append('build_server_id', buildServerId);

  const response = await axios({
    url,
    method: 'POST',
    data: form,
    headers: {
      Accept: '*/*',
      'Accept-Language': 'en-US,en;q=0.9',
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/105.0.0.0 Safari/537.36',
      cookie: page.headers['set-cookie']?.join('; '),
      ...form.getHeaders(),
    },
  });

  const $$ = cheerio.load(response.data);
  const payload = JSON.parse($$('input[name=form_value_input]').val());
  payload['text[]'] = payload.text;
  delete payload.text;

  const { data } = await axios.post(
    'https://en.ephoto360.com/effect/create-image',
    new URLSearchParams(payload),
    {
      headers: {
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/105.0.0.0 Safari/537.36',
        cookie: page.headers['set-cookie']?.join('; '),
      },
    }
  );

  return buildServer + data.image;
}

module.exports = { ephoto };
