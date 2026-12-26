/*
 * The pictures of the paid catalog: file name → SHA-256 of the bytes, for every file any catalog
 * package has shipped. They belong to the catalog and must never reach the account server
 * (docs/HESAP_SENKRON.md §17.4), whatever name or note they are found under, so the media sync
 * skips these bytes. A learner's own file that happens to have one of these names is renamed
 * before it is sent, so the name means the catalog's picture on every device.
 *
 * `lib/catalogMediaFiles.test.ts` compares the list with the bundled package. `_AnKingRound.png`,
 * which an early package also carried (lib/catalogRetiredMedia.ts), is left out: it came from a
 * publicly shared note type, and a learner who uses that note type has it as a file of their own.
 */
export const CATALOG_MEDIA_FILES: Readonly<Record<string, string>> = {
    '1614756385555.jpg': '8e4665df549719b46c642050215aa649fc19194251c6f343529d5b877e27b73a',
    '1618943040171.jpg': '436ebcf2990ba4a325d128c15fa8d4d43f095d18c458d99c06204f82edaa34f7',
    '1618993350127.jpg': 'ddf21a41e0306a2fc5c0b9c44fc3c5f460706727bdef4e6b1de316f3602e861f',
    '1620511921178.jpg': 'd29e295f64a8b64655243df4d9d29037f4469a67d6dcee21084f1c4a1372a65c',
    '1620833239191.jpg': '6cde18d527e3de5d76af2ad8d20a704bba20c03ab13d7eac9241a232cf8ce60b',
    '220px-Rieske_Fe2S2.svg.png': 'a331e24f52774ff1d36f1a66321bdf075699b7b0807f57a4741f811cfc30fedc',
    '240px-PRE-OPERATIVE_PINGUECULA.JPG': 'eb66ab42ec9d34317ba2e932b18989a6a4e19d802cd4f1b0e130cb80ace3ba9c',
    '270px-Pterygium_Slitlamp.jpg': '497d0fcc59a9564952f1b3aa05cde47fc16af88e5e6318e9cb245438ba4ccb15',
    '901px-Disekce_klasifikace_DeBakey_a_Stanford.png': '3c178bc5893f33a75abff49a8bb74358c8385d9b1b36c7fd8b19a8c514839d5b',
    'A318195_1_En_12_Fig2_HTML.gif': '115b78c1b48764d99f65cbbb2ef5e4917eb9090425aa12a0c6f957449891785e',
    'PMC4525130_cnr-4-137-g001.png': 'ed29dd3e60527d46bb72f5a94a39de8e4100786546974fc2f353484031e0b261',
    'image-04edc3f0011120bf979d55878df8bbf735cf2859.png': 'af4daf96439565e19c0f50d51ba34b431abde5d0ab075e86633efd4ae7a27d7b',
    'image-06429983c7a1c1a1f32f2e20229408bb0e9e5434.jpg': '5cb42959e9285d921de2063714bf1e2b5aede1d5abd8656dcbdcbf4e1a624549',
    'image-12129b11e8f27c76498560f8ff1ffbfc5cda8941.png': 'eb700caa7beef49b506ab9faea44a6e1aa73043dbbba1456b5875407917b5383',
    'image-65e3fece73523846ff3e652f0849b53937d39d4b.png': '8f6665b21e11a4a55d5322ae07932966cea6a4d426b20694f8236698c052f798',
    'image-ab7037e094343cebd0dc3ddf8ea75bd300bc0f35.png': 'b3644fd3625cc0870f1d397769150eaf7b216e7875c4b814a7bf7e0191f39cfe',
    'image-b2d0fde26cd9f9e827660e18160fe45ee653734b.jpg': 'e4cd89a9f8309c9a89ae4c812507ff7c9bc2508a255045c5ba413f7b504c4990',
    'image-ce81083811b9cde377493c43d45e79bdce951ede.jpg': '23ca07dcae07ae97437b242cde45a0ea4642232184c4fa912dfd017128b737d4',
    'jvp-pericarditis-tamponade.png': 'e6cb066348dd92092de2b382f5cc4c290fb8c813730bb11a76133eef27516534',
    'lLjCRtAXyWz3QPN-KPDhosuXBu9JsKp2-sOA_VmmrwErANMWJYLIRpG8L10GpKsAD9yTWe3CCuedulfCEKVqL4Uru9gdwk1Aosx00XJnfXuTfgeqJQO.jpg': '39315c372c45f0b1592863717dc7455738353b8bccad94cf9b421fead1832779',
    'paste-0d04292ca096d958001c66dc7556687ae31f17b0.jpg': 'e5f517bcefbe4cbc99ba9a85ed9262690719f1dc520e2ae47d398418583cb0c4',
    'paste-130a9dad38495144a3489fb9dc636df73fddff5d.jpg': '4aee2f4a94af9bd554dc3b3d8fc16f94793192c1ed90ea11433f58fa9c3fb7ec',
    'paste-14565374e4ffb47682acae4d9f641bcccd953c83.jpg': 'b2d51ce709286e4b8ba383841b318f092f81c97ed0da7f028977dc46281761aa',
    'paste-198d8dc93a9e66a3b5a0d671a16f8744ed8934e5.jpg': '643ac7f996807f7df2d462c1337288bc6df5ec17c2066f23c02c1d3fb42dd9e6',
    'paste-1c111d5e1fcf59e642fdd39ae4ac0cc84a066a5a.jpg': '7595ba341ac27ae9fc1017007c25dfd4df838f112be0d3c5bd0dd74158c8941d',
    'paste-2018190c75594d6b9e6f6b27c87e872542dd5bb8.jpg': '5cd3c9d8bad6d9340bd20f62b3ac01c9060f414efec641f28259be2c28c40439',
    'paste-2983033d2dcd94519aaa7826042300b50ee50964.jpg': '41c5e27c1b226f2ce8760b3f40a8d3b175490d7a53e907821f254d57a015dc6b',
    'paste-340f2f5103b567e2a036b66699ad88bec236b9ac.jpg': '8e3d886ae42e7164789cd8ba8384c820aa52e8fdc0fda986caa1535c260c7bae',
    'paste-3762ce95222ea7b58178c9c532ef0fc5d59faea1.jpg': '479bb4783f0a78462b2ac71db01ec6d2324a1c3ab9325f36f9bf587b3a28d433',
    'paste-3adcbfa5510a01b51610838b5ac57148453da150.jpg': '0db68aeee64048656c9746e84c20f44a3cfa130d9670da3a2c9c8d41c46598a4',
    'paste-47491a8ddca13938f2ccad157295ff436f6828ce.jpg': '356771ed930a5c2d4149f971cd0e43b7640dcad786c31e791a6a1d5210f2834c',
    'paste-4ad7b9d59d921d03afd6f7b62d17c7c550cc69f6.jpg': '072c8a2971f615e8d946f1d24db76fccfad03c0e1761b999e6107467166520cb',
    'paste-4fffa443fd6ab887778010b1b92c28262a31197f.jpg': '29be74bd42b3ca9f58fe64edef43fa062de26d9ddaa402e723e84789bf48fd0c',
    'paste-5426d74e86a8f32a2e610f79eefe1cf9bbd12646.jpg': '9f9faa3ddfc71169a5a88440136d2bb54ed86ee8488b714916c438f44a453ce7',
    'paste-57822a18fbfb41758523c1f6faf9204f5fc49913.jpg': '188b3a1d871373f66069389e3e2fd019092e68640e858932dca87090537ee225',
    'paste-6748c0abafdde5887c2651fb6aa2122be8af9d51.jpg': '4c28f24bd9daa3b02adaec70569e64c3345d0d7463fa1c345cba3a3335197245',
    'paste-7e7229dae5173cd21fc9d72f7f100c95157814c6.jpg': '161ce07f040b4780ebd37ec8dbb9e2a4137e6a34dd00a0c208351446cff8dc9f',
    'paste-94353404adf40de101213b09e2904ed861de185c.jpg': 'bb8fbd8d3311a7ac809f10face489e86ae006a595926e8407d23ed238fedf009',
    'paste-9824e906f52e8f843485687be7390f178b8cc1a7.jpg': '83c74d965d3f9ea12778453d2f343d6d6ee7dafffeda3954e152d53ba2d2a790',
    'paste-a06c7f55aea4f8669e1381886a346e77574489ae.jpg': '1ec57d1cdc4d5e7b8f259cf1761fda70a86cf0baece58feb5071c49469a37e37',
    'paste-a25a5fbd46226f5c447620f2f6f619893348c9b2.jpg': 'ea5cfe3d074996c23187555d2ad894e997a8bc4b34dd258586e7f16a58e21685',
    'paste-b2e17aeca026cd06a9537e1d58ab40422a8e330a.jpg': '51205eeb3043455926b96b0350ccc771ed1c6ba6172a15355af079c7d4e0e8c7',
    'paste-c286c13ce57f66c3f6041da40d0db0ba22b75405.jpg': '68fe522279fff6711b779c5e9219c7ac9a34abbdcce0f2264757ba5ed4c6db65',
    'paste-c643d0c94d42cad84c0afab34a85ec95463067cd.jpg': '3bf32124413b8b3fd57e986834a3b793d12b5fc5bce7cd895505eecb05f76e25',
    'paste-c6f7b6689bc9b7d9586fc0da9f32387f065bf794.jpg': '7ea559f4e04739d10e4b1a9beecc648cccc0957cca24d3a953a68cac5df09adb',
    'paste-dcdbe43bce992fb69d1ba4af8f1a1e598fc7ec70.jpg': 'b26752f4fa17942e1384b6fa00ef3d8b4bddd1fae4271ff13442a6cd9781ca24',
    'paste-effe0df442c75d0305ca6b582034a2939080fc2e.jpg': '105f69f563d01bc77022936ca4c2412e903e31971f623426b84915f95690a889',
    'paste-ff50dc461c89f05e50dac92aa4f9cbb11fbf56c2.jpg': '50323bbfe2c9582d0e60b57a67f4168c6bc1b5c5883298615dc16d0a283dc6fd',
};

const HASHES: ReadonlySet<string> = new Set(Object.values(CATALOG_MEDIA_FILES));

export function isCatalogMediaHash(sha: string): boolean {
    return HASHES.has(sha);
}

export function isCatalogMediaName(name: string): boolean {
    return Object.prototype.hasOwnProperty.call(CATALOG_MEDIA_FILES, name);
}
