const fs = require("fs");
const path = require("node:path");
const { validate, bulkValidate } = require("../libs/fileValidator");


async function getPackInfo(dir) {
    return new Promise((resolve, reject) => {
        try {
            const packFile = JSON.parse(fs.readFileSync(path.join(dir, "pack.json")).toString());
          
            resolve(packFile);
        } catch (err) {
            resolve(false);
        }
    });
}

async function getAllPackData(dir) {
    return new Promise((resolve, reject) => {
        try {
            const packFile = JSON.parse(fs.readFileSync(path.join(dir, "pack.json")).toString());
        

            // Get Index File (Only Mods or equivlent)

            let indexFile = JSON.parse(fs.readFileSync(path.join(dir, "index.json")).toString()).filter(obj => obj.metafile);
            let metaList = [];
            for (let meta of indexFile) {
                let metaLoc = path.join(dir,meta.file);
                let {name, filename, fileId,download, slug} = JSON.parse(fs.readFileSync(path.join(metaLoc)).toString());
                let metaObj = {
                    name,filename,version:fileId,source:download.mode.replace('metadata:',''),slug
                }
                metaList.push(metaObj);
            }
                let fullItem = {
                ...packFile,
                modList:metaList
            };
            
            resolve(fullItem);
        } catch (err) {
            resolve(false);
        }
    });
}

async function verifyModpackIntegrity(mPackPath) {
    return new Promise(async (resolve, reject) => {
        try {
            let startTime = Date.now();

            let mPackContents = fs.readdirSync(mPackPath);
            let requiredFiles = ['index.json', 'pack.json'];
            for (let req of requiredFiles) {
                if (!mPackContents.includes(req)) {
                    resolve(false)
                }
            }

            // Get pack.json
            let packInfo = await getPackInfo(mPackPath);

            // Validate Index.json
            let validIndex = await validate({ file: path.join(mPackPath, 'index.json'), hash: packInfo.index.hash });


            if (!validIndex) {
                resolve({ passed: false, failed: [{ file: 'index.json', hash: packInfo.index.hash }] })
            }

            // Get Index

            let index = await getPackIndex(mPackPath);

            let validateIndex = await bulkValidate(index, mPackPath);
            if (validateIndex.length !== 0) {
                resolve({ passed: false, failed: validateIndex })
            }
            let endTime = Date.now()
            resolve({ passed: true, failed: [], took: `${endTime - startTime}ms` })



        } catch (e) {
            reject(e)
        }

    })
}

async function getPackIndex(dir) {
    return new Promise((resolve, reject) => {
        try {
            const packFile = JSON.parse(fs.readFileSync(path.join(dir, "index.json")).toString());
            resolve(packFile);
        } catch (err) {
            resolve(false);
        }
    });
}

module.exports = { getPackIndex, getPackInfo, verifyModpackIntegrity, getAllPackData}