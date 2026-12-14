const disbl = "disabled";
const chck = "checked";
const classHide = "visually-hidden";
const apiLink = "/api?action=";
const spiner = $('<span>', {
	"role": "status",
	"class": "spinner spinner-border spinner-color spinner-border-sm"
}).css("margin-left", "10px");
const spiner2 = $("<span>", {
	"class": classHide
});

const statusOk = $('<span>', {
	"role": "status",
}).css("margin-left", "10px").text("✅");

const statusFail = $('<span>', {
	"role": "status",
}).css("margin-left", "10px").text("❌");

const zbFwInfoUrl = "https://raw.githubusercontent.com/codm/XZG/zb_fws/ti/manifest.json";

const headerText = ".modal-title";
const headerBtnClose = ".modal-btn-close";
const modalBody = ".modal-body";
const modalBtns = ".modal-footer";

const pages = {
	API_PAGE_ROOT: { num: 0, str: "/" },
	API_PAGE_GENERAL: { num: 1, str: "/general" },
		// API_PAGE_ETHERNET: { num: 2, str: "/ethernet" },
	API_PAGE_NETWORK: { num: 2, str: "/network" },
	API_PAGE_ZIGBEE: { num: 3, str: "/zigbee" },
	API_PAGE_TOOLS: { num: 5, str: "/tools" },
	API_PAGE_MQTT: { num: 7, str: "/mqtt" }
}

const commands = {
	CMD_ZB_ROUTER_RECON: 0,
	CMD_ZB_RST: 1,
	CMD_ZB_BSL: 2,
	CMD_ESP_RES: 3,
	CMD_ADAP_LAN: 4,
	CMD_ADAP_USB: 5,
	CMD_LED_ACT: 6,
	CMD_ZB_FLASH: 7,
	CMD_CLEAR_LOG: 8,
	CMD_ESP_UPD_URL: 9,
	CMD_ZB_CHK_FW: 10,
	CMD_ZB_CHK_HW: 11,
	CMD_ZB_LED_TOG: 12,
	CMD_ESP_FAC_RES: 13,
	CMD_ZB_ERASE_NVRAM: 14,
	CMD_DNS_CHECK: 15,
	CMD_CLIENT_CHECK: 16
}

const api = {
	actions: {
		API_GET_PAGE: 0,
		API_GET_PARAM: 1,
		API_STARTWIFISCAN: 2,
		API_WIFISCANSTATUS: 3,
		API_GET_FILELIST: 4,
		API_GET_FILE: 5,
		API_SEND_HEX: 6,
		API_WIFICONNECTSTAT: 7,
		API_CMD: 8,
		API_GET_LOG: 9,
		API_DEL_FILE: 10 //,
		//API_FLASH_ZB: 11
	},
	pages: pages,
	commands: commands
}

const IconsStatusCodes = {
	OK: 1,
	WARN: 2,
	ERROR: 3
};

let intervalIdUpdateRoot;
let intervalTimeUpdateRoot;

let updateValues = {};


function applyScale(baseScale) {
	const switchScale = 0.8 + baseScale * 0.4; // 0.8 min > 1.2 max > 0.4 diff
	const selectScale = 0.7 + baseScale * 0.3; // 0.7 min > 1.0 max > 0.3 diff

	document.querySelectorAll('label[for="toggleBtn"]').forEach(function (element) {
		element.style.transform = `scale(${switchScale})`;
	});

	const langSelect = document.getElementById('langSel');
	if (langSelect) {
		langSelect.style.transform = `scale(${selectScale})`;
	}
}


function handleResize() {
	if (window.innerWidth <= 767) {
		applyScale(0.8);
		$(".ui_set").removeClass("hstack");
		$(".ui_set").addClass("vstack");
		$(".switch-container").css("margin-left", "");
		$("#pageName").hide();
	} else {
		applyScale(1.0);
		$(".ui_set").removeClass("vstack");
		$(".ui_set").addClass("hstack");
		$(".switch-container").css("margin-left", "0.3em");
		$("#pageName").show();
	}
}

window.addEventListener('resize', handleResize);
document.addEventListener('DOMContentLoaded', function () {
	setTimeout(connectEvents(), 300);
	const savedLang = localStorage.getItem("selected-lang");
	const browserLang = navigator.language ? navigator.language.substring(0, 2) : navigator.userLanguage;
	let preferredLang = [savedLang, browserLang].find(l => languages.some(lang => lang.value === l)) || 'en'; // saved language may have been removed

	changeLanguage(preferredLang);
});

function identifyLed(event, element, led) {
	event.preventDefault();

	const offLed = '💡';
	const onLed = '⭕';
	let count = 0;

	function toggleEmoji() {
		element.innerHTML = element.innerHTML === offLed ? onLed : offLed;
		count++;

		if (count < 11) { // Needed changes x 2 + 1
			setTimeout(toggleEmoji, 500);
			return
		}

		element.innerHTML = offLed;
	}

	$.get(apiLink + api.actions.API_CMD + "&cmd=" + api.commands.CMD_LED_ACT + "&act=3&led=" + led, function (data) {
		toggleEmoji();
	}).fail(function () {
		alert(i18next.t('c.ercn'));
	});
}

$(document).ready(function () { //handle active nav
	$("a[href='" + document.location.pathname + "']").addClass('active');
	loadPage(document.location.pathname);

	if (isMobile()) {
		$("#pageContent").removeClass("container");//no containers for mobile
	}

	handleResize();
	handleClicks();
	handleMsg();
});

function zbOta() {
	let file = $("#zbFirmware")[0].files[0];
	let reader = new FileReader();
	let text;
	let hex;
	reader.onload = function (e) {
		if (isHex(reader.result)) {
			text = reader.result;

			text.split("\n").forEach(function (line, index, arr) {
				if (index === arr.length - 1 && line === "") return;
				hex += text.slice(-(text.length - 9), -2).toUpperCase();
				let hexSize = hex.split(" ").length;
				$.get(apiLink + api.actions.API_SEND_HEX + "&hex=" + hex + "&size=" + hexSize, function (data) {
				});
			});
			const hmax = 248;
			let pos = hmax;
			for (let index = 0; index < (hex.length / hmax); index++) {
				pos += hmax;
			}
		} else {
			alert("This file format not suported!");
		}
	}
	reader.readAsText(file);

}

function isHex(txt) {
	var regex = /[0-9A-Fa-f]{21}/g;
	return regex.test(txt);
}

function copyCode() {
	let textArea = $("#generatedFile");
	if (!navigator.clipboard) {
		textArea.focus();
		textArea.select();
		try {
			let successful = document.execCommand('copy');
			let msg = successful ? 'successful' : 'unsuccessful';
		} catch (err) {
		}
	} else {
		navigator.clipboard.writeText(textArea.val());
	}
	$("#clipIco").attr("xlink:href", "icons.svg#clipboard2-check");
}

function generateConfig(params) {
	let result;
	const mist_cfg_txt = `baudrate: ${$("#baud").val()}
# ${i18next.t('p.zi.cfg.dzl')}
  disable_led: false
# ${i18next.t('p.zi.cfg.sopm')}
advanced:
  transmit_power: 20`;
	const ip = window.location.host;
	const port = $("#port").val();
	if (ip == "192.168.1.1") $(".ap-alert").removeClass(classHide);
	switch (params) {
		case "zha":
			result = "socket://" + ip + ":" + port;
			break;
		case "z2m":
			result = `# ${i18next.t('p.zi.cfg.ss')}
serial:
# ${i18next.t('p.zi.cfg.lxzg')}
  port: tcp://${ip}:${port}
  adapter: zstack
  ${mist_cfg_txt}`;
			break;
		case "usb":
			result = `# ${i18next.t('p.zi.cfg.ha')}
# ${i18next.t('p.zi.cfg.lin')}
# ${i18next.t('p.zi.cfg.ss')}
serial:
# ${i18next.t('p.zi.cfg.lxzg')}
  port: ${i18next.t('p.zi.cfg.dp')}
  adapter: zstack
  ${mist_cfg_txt}`;
			break;

		default:
			break;
	}
	$("#generatedFile").val(result);
}

function fillFileTable(files) {
	const icon_file = `<svg class="card_icon file_icon" viewBox="0 0 16 16"><use xlink:href="icons.svg#file" /></svg>`;
	//const icon_del = `<svg class="card_icon del_icon" viewBox="0 0 16 16"><use xlink:href="icons.svg#magic" /></svg>`;
	const icon_del = `❌`;
	files.forEach((elem) => { //.slice(0, files.length - 1)
		if (elem.size > 0) {
			let $row = $("<tr>").appendTo("#filelist")
			$("<td class='col-min-width'>" + icon_file + "</td>").appendTo($row);
			$("<td><a href='#config_file' onClick=\"readFile(event, '" + elem.filename + "');\">" + elem.filename + "</a></td>").appendTo($row);
			$("<td>" + elem.size + "B</td>").appendTo($row);
			$("<td class='text-end col-min-width'><a href='' style='text-decoration: none !important;' onClick=\"delFile(event, '" + elem.filename + "');\">" + icon_del + "</a></td>").appendTo($row);
		}
	});
}

function sendHex() {
	let hex = $("#sendHex").val().toUpperCase();
	let hexSize = hex.split(" ").length;
	$.get(apiLink + api.actions.API_SEND_HEX + "&hex=" + hex + "&size=" + hexSize, function (data) {
		$("#sendHex").val("");
	});
}

function setIconGlow(iconId, state, show = true) {
	const icon = document.getElementById(iconId);
	if (icon) {
		switch (state) {
			case IconsStatusCodes.ERROR:
				color = '#fc0500'; // danger
				break;
			case IconsStatusCodes.WARN:
				color = '#e9cf01'; // warn
				break;
			case IconsStatusCodes.OK:
				color = '#01b464'; // success
				break;
			default:
				color = '#000000'; // black
		}
		icon.style.filter = color ? `drop-shadow(0 0 1px ${color})
                                    drop-shadow(0 0 2px ${color})
                                    drop-shadow(0 0 4px ${color})` : 'none';
		icon.style.backgroundColor = color ? color : 'transparent';
		icon.style.border = color ? `2px solid ${color}` : 'none';
		if (show) {
			icon.classList.remove(classHide);
		} else {
			icon.classList.add(classHide);
		}
	}
}

function loadPage(url) {
	delete updateValues.zbRole;

	if (window.location.pathname !== url) {
		window.history.pushState("", document.title, url);
	}

	switch (url) {
		case api.pages.API_PAGE_ROOT.str:
			apiGetPage(api.pages.API_PAGE_ROOT);
			break;
		case api.pages.API_PAGE_GENERAL.str:
			apiGetPage(api.pages.API_PAGE_GENERAL);//, () => {
			break;
		case api.pages.API_PAGE_MQTT.str:
			apiGetPage(api.pages.API_PAGE_MQTT, () => {
				if ($("#MqttEnable").prop(chck) == false) {
					MqttInputDsbl(true);
				}
			});
			break;
		case api.pages.API_PAGE_NETWORK.str:
			apiGetPage(api.pages.API_PAGE_NETWORK, () => {

				if ($("#ethEnbl").prop(chck)) {
					EthEnbl(true);
				}
				else {
					EthEnbl(false);
				}

				if ($("#ethDhcp").prop(chck)) {
					EthDhcpDsbl(true);
				}
				else {
					EthDhcpDsbl(false);
				}

				if ($("#wifiSsid").val().length > 1) {
					setTimeout(() => {
						$("#collapseWifiPass").collapse("show");
					}, 500);
				}
				/*$.get(apiLink + api.actions.API_GET_PARAM + "&param=coordMode", function (data) {
					if (parseInt(data) != 1) {//not in wifi mode
						$(".card").addClass("card-disabled");
						toastConstructor("wifiDisabled");
					}
				});*/

				if ($("#wifiEnbl").prop(chck)) {
					WifiEnbl(true);
				}
				else {
					WifiEnbl(false);
				}
				if ($("#wifiDhcp").prop(chck)) {
					WifiDhcpDsbl(true);
				} else {
					WifiDhcpDsbl(false);
				}

				if ($("#wgEnable").prop(chck) == false) {
					WgInputDsbl(true);
				}
				if ($("#hnEnable").prop(chck) == false) {
					HnInputDsbl(true);
				}
			});
			break;
		case api.pages.API_PAGE_ZIGBEE.str:
			apiGetPage(api.pages.API_PAGE_ZIGBEE, () => {
				generateConfig("z2m");
			});
			break;
		case api.pages.API_PAGE_TOOLS.str:
			apiGetPage(api.pages.API_PAGE_TOOLS, () => {
				if ($("#webAuth").prop(chck)) {
					SeqInputDsbl(false);
				}
				if ($("#fwEnabled").prop(chck)) {
					SeqInputDsblFw(false);
				}

				$.get(apiLink + api.actions.API_GET_FILELIST, function (data) {
					fillFileTable(data.files);
				});
				loadFwInfo();
				$.get(apiLink + api.actions.API_GET_PARAM + "&param=refreshLogs", function (data) {
					if (parseInt(data) >= 1) {
						logRefresh(parseInt(data) * 1000);
					} else {
						logRefresh(1000);
					}
				});
			});
			break;
		default:
			apiGetPage(api.pages.API_PAGE_ROOT);
			break;
	}
	if (url != api.pages.API_PAGE_NETWORK.str && $('.toast').hasClass("show")) {
		if ($('#toastBody').text().indexOf("Wi-Fi mode") > 0) {
			$('.toast').toast('hide');
		}
	}
}

function espReboot() {
	$.get(apiLink + api.actions.API_CMD + "&cmd=" + api.commands.CMD_ESP_RES);
}

function localizeTitle(url) {
	let page_title = "";
	switch (url) {
		case api.pages.API_PAGE_ROOT.str:
			page_title = i18next.t('l.st');
			break;
		case api.pages.API_PAGE_GENERAL.str:
			page_title = i18next.t('l.ge');
			break;
		case api.pages.API_PAGE_NETWORK.str:
			page_title = i18next.t('l.ne');
			break;
		case api.pages.API_PAGE_ZIGBEE.str:
			page_title = i18next.t('l.zi');
			break;
		case api.pages.API_PAGE_MQTT.str:
			page_title = i18next.t('l.mq');
			break;
		case api.pages.API_PAGE_TOOLS.str:
			page_title = i18next.t('l.to');
			break;
	}
	$("[data-r2v='pageName']").text(page_title);//update page name
	$("title[data-r2v='pageName']").text(page_title + " - CZC");//update page title
}

function apiGetPage(page, doneCall, loader = true) {
	let animDuration = 0;
	const locCall = doneCall;
	if (loader) {
		animDuration = 200;
		showPreloader(true);
	}
	$("#pageContent").fadeOut(animDuration).load(apiLink + api.actions.API_GET_PAGE + "&page=" + page.num, function (response, status, xhr) {
		if (status == "error") {
		} else {
			if (loader) {
				showPreloader(false);
			}
			if (xhr.getResponseHeader("Authentication") == "ok") $(".logoutLink").removeClass(classHide);
			$("#pageContent").fadeIn(animDuration);

			$("form.saveParams").on("submit", function (e) {
				const $target = $(e.currentTarget);
				e.preventDefault();
				showWifiCreds();
				if (this.id === "netCfg") {
					var ethEnblSw = document.getElementById('ethEnbl').checked;
					var wifiEnblSw = document.getElementById('wifiEnbl').checked;
					if (!ethEnblSw && !wifiEnblSw) {
						toastConstructor("anyNetEnbl");
						setTimeout(function () {
							$('.toast').toast('hide');
						}, 10000);
						return;
					}
				}

				const btn = $target.find("button[type='submit']");
				$(':disabled').each(function (e) {
					$(this).removeAttr('disabled');
				});
				spiner.appendTo(btn);
				spiner2.appendTo(btn);
				btn.prop("disabled", true);
				let data = $(this).serialize() + "&pageId=" + page.num;//add page num
				const target = $target.data('target');
				if(target) {
					data += "&target=" + target
				}

				$.ajax({
					type: "POST",
					url: e.currentTarget.action,
					data: data,
					success: function () {
						if(target == "network" || target == "serialSettings") {
							modalConstructor("saveOk");
						}
					},
					error: function () {
						alert(i18next.t('c.erss'));
					},
					complete: function () {
						spiner.remove();
						spiner2.remove();
						btn.prop("disabled", false);
					}
				});
			});
			$("button").click(function () {
				const btnFail = "btn-cmd-fail";
				const btnSuccess = "btn-cmd-success";

				const jbtn = $(this);
				const cmd = jbtn.attr("data-cmd");
				if (cmd) {
					spiner.appendTo(jbtn);
					//spiner2.appendTo(jbtn);
					jbtn.prop("disabled", true);
					$.get(apiLink + api.actions.API_CMD + "&cmd=" + cmd, function (data) {
						spiner.remove();
						jbtn.prop("disabled", false);
						statusOk.appendTo(jbtn);
						setTimeout(function (jbtn) {
							statusOk.remove();
							if (cmd == 3) {
								modalConstructor("restartWait");
							}
						}, 2000, jbtn);
					}).fail(function () {
						spiner.remove();
						jbtn.prop("disabled", false);
						statusFail.appendTo(jbtn);
						setTimeout(function (jbtn) {
							statusFail.remove();
						}, 2000, jbtn);
					});
				}
			});


			let selectedTimeZone = null;
			if (xhr.getResponseHeader("respValuesArr") !== null) {
				const values = JSON.parse(xhr.getResponseHeader("respValuesArr"));
				for (const property in values) {
					if (property === "timeZoneName") {
						selectedTimeZone = values[property];
						continue;
					}
					if (property === "hwBtnIs") {
						//hwBtnIs
						continue;
					}
					if (property === "hwLedUsbIs") {
						if (values[property]) {
							showDivById('ledsCard');
							showDivById('modeLedBtn');
						}
						continue;
					}
					if (property === "hwLedPwrIs") {
						if (values[property]) {
							showDivById('ledsCard');
							showDivById('pwrLedBtn');
						}
						continue;
					}
				}
				dataReplace(values);
			}
			updateLocalizedContent();

			$('[title]').each(function () {
				var title = $(this).attr('title');
				setTitleAndActivateTooltip(this, title);
			});

			if (xhr.getResponseHeader("respTimeZones") !== null) {
				const zones = JSON.parse(xhr.getResponseHeader("respTimeZones"));
				const $dropdown = $("#timeZoneId");
				$dropdown.empty();

				if (Array.isArray(zones)) {
					zones.forEach(item => {
						let option = new Option(item, item);
						if (item === selectedTimeZone) {
							option.selected = true;
						}
						$dropdown.append(option);
					});
				} else {
					console.error("zones is not an array");
				}
			}

			if (typeof (locCall) == "function") locCall();//callback
		}
	});
}

function showDivById(divId) {
	$('#' + divId).removeAttr('hidden');
}

function getReadableTime(beginTime) {
	let elapsedTime = beginTime; // Прошедшее время в миллисекундах
	let seconds = Math.floor(elapsedTime / 1000); // Конвертируем в секунды
	let minutes = Math.floor(seconds / 60); // Конвертируем в минуты
	let hours = Math.floor(minutes / 60); // Конвертируем в часы
	let days = Math.floor(hours / 24); // Конвертируем в дни

	seconds %= 60;
	minutes %= 60;
	hours %= 24;

	let readableTime = `${days} d ` +
		`${hours < 10 ? '0' : ''}${hours}:` +
		`${minutes < 10 ? '0' : ''}${minutes}:` +
		`${seconds < 10 ? '0' : ''}${seconds}`;

	return readableTime;
}

function setTitleAndActivateTooltip(element, newTitle) {
	if (element) {
		element.setAttribute('data-bs-original-title', newTitle);

		let tooltipInstance = bootstrap.Tooltip.getInstance(element);

		if (tooltipInstance) {
			tooltipInstance.update();
		} else {
			new bootstrap.Tooltip(element, {
				placement: 'bottom',
				boundary: 'viewport'
			});
		}
	}
}

function showCardDrawIcon(property, values) {
	if (property === "ethConn") {
		showDivById("ttEt");
		let status;

		if (values[property] === 1) {
			status = IconsStatusCodes.OK;
		} else {
			status = IconsStatusCodes.ERROR;
		}
		setIconGlow('ethIcon', status);
	}

	if (property === "wifiMode") {
		showDivById("ttWi");
	}

	if (property === "wifiConn") {
		let status = IconsStatusCodes.ERROR;

		const wifiMode = values.wifiMode;

		const wifiConn = values[property];

		if (wifiMode == 1) {
			if (wifiConn == 1) {
				status = IconsStatusCodes.OK;
			}
			else if (wifiConn == 2) {
				status = IconsStatusCodes.WARN;
			}
			else {
				status = IconsStatusCodes.ERROR;
			}
		}
		else if (wifiMode == 2) {
			if (wifiConn == 1) {
				status = IconsStatusCodes.OK;
			}
			else if (wifiConn == 2) {
				status = IconsStatusCodes.WARN;
			}
			else {
				status = IconsStatusCodes.ERROR;
			}
		}
		setIconGlow('wifiIcon', status);
	}

	if (property === "connectedSocketStatus") {
		let status;

		if (values[property] > 0) {
			status = IconsStatusCodes.OK;
		} else {
			status = IconsStatusCodes.ERROR;
		}

		setIconGlow('socketIcon', status);
	}

	if (property === "mqConnect") {
		showDivById("ttMq");
		let status;

		if (values[property] === 1) {
			status = IconsStatusCodes.OK;
		} else {
			status = IconsStatusCodes.WARN;
		}
		setIconGlow('mqttIcon', status);
	}

	if (property === "wgInit") {
		showDivById("ttWg");
		let status;

		const wgInit = values[property];
		const wgConnect = values.wgConnect;

		if (wgInit === 1 && wgConnect === 1) {
			status = IconsStatusCodes.OK;
		} else if (wgInit === wgInit) {
			status = IconsStatusCodes.WARN;
		} else {
			status = IconsStatusCodes.ERROR;
		}
		setIconGlow('vpnIcon', status);
	}
	if (property === "hnInit") {
		showDivById("ttHn");
		let status;

		if (values[property] === 1) {
			status = IconsStatusCodes.OK;
		} else {
			status = IconsStatusCodes.ERROR;
		}
		setIconGlow('vpnIcon', status);
	}

	if (property === "ccMode") {
		const ccMode = getCcModeFromIndex(values[property]);
		let text;

		const configGeneratorWrapper = document.getElementById("configGeneratorWrapper");
		const serialConfigurationWrapper = document.getElementById("serialConfigurationWrapper");
		const routerConfigInformation = document.getElementById("routerConfigInformation");
		const ccModeSwitchWrapper = document.getElementById("ccModeSwitchWrapper");

		if (configGeneratorWrapper) {
			configGeneratorWrapper.classList.add("d-none");
		}
		if (serialConfigurationWrapper) {
			serialConfigurationWrapper.classList.add("d-none");
		}
		if (routerConfigInformation) {
			routerConfigInformation.classList.add("d-none");
		}

		switch (ccMode) {
			case "coordinator":
				text = i18next.t('md.zb.dtc');
				if (configGeneratorWrapper) {
					configGeneratorWrapper.classList.remove("d-none");
				}
				if (serialConfigurationWrapper) {
					serialConfigurationWrapper.classList.remove("d-none");
				}
				break;
			case "router":
				text = i18next.t('md.zb.dtr');
				if (routerConfigInformation) {
					routerConfigInformation.classList.remove("d-none");
				}
				break;
			case "openthread":
				text = i18next.t('md.zb.dtt');
				break;
			default:
				text = "[ERROR] Unknown Mode";
				break;
		}
		document.getElementById("ccMode").innerHTML = text;
	}
}

function updateTooltips() {
	let valueToSet = "";
	if (updateValues.connectedSocketStatus > 0) {
		valueToSet = i18next.t('p.st.zbc.sccy', { count: updateValues.connectedSocketStatus });
	}
	else {
		valueToSet = i18next.t('p.st.zbc.sccn');
	}
	valueToSet = valueToSet + "<br><i>" + getReadableTime(updateValues.uptime - updateValues.connectedSocket) + "</i>"
	let element = document.getElementById('socketIcon');
	setTitleAndActivateTooltip(element, '<b>' + valueToSet + '</b>');

	if (updateValues.ethConn) {
		valueToSet = i18next.t('c.conn');
		valueToSet = valueToSet + "<br><i>" + updateValues.ethIp + "</i>";
	}
	else {
		valueToSet = i18next.t('c.disconn');
	}
	element = document.getElementById('ethIcon');
	setTitleAndActivateTooltip(element, '<b>' + valueToSet + '</b>');

	if (updateValues.wifiConn) {
		valueToSet = i18next.t('c.conn');
		valueToSet = valueToSet + "<br><i>" + updateValues.wifiIp + "</i>";
		valueToSet = valueToSet + "<br>" + updateValues.wifiSsid;
	}
	else {
		valueToSet = i18next.t('c.disconn');
	}
	element = document.getElementById('wifiIcon');
	setTitleAndActivateTooltip(element, '<b>' + valueToSet + '</b>');

	if (updateValues.mqConnect) {
		valueToSet = i18next.t('c.conn');
		valueToSet = valueToSet + "<br><i>" + updateValues.mqBroker + "</i>";
	}
	else {
		valueToSet = i18next.t('c.disconn');
	}
	element = document.getElementById('mqttIcon');
	setTitleAndActivateTooltip(element, '<b>' + valueToSet + '</b>');

	if (updateValues.wgConnect) {
		valueToSet = i18next.t('c.conn');
		//valueToSet = valueToSet + "<br><i>" + updateValues.wifiIp + "</i>";
	}
	else {
		valueToSet = i18next.t('c.disconn');
	}
	element = document.getElementById('vpnIcon');
	setTitleAndActivateTooltip(element, '<b>' + valueToSet + '</b>');

	valueToSet = i18next.t('p.st.dic.du');
	valueToSet = valueToSet + "<br><i>" + getReadableTime(updateValues.uptime) + "</i>";
	element = document.getElementById('clock');
	setTitleAndActivateTooltip(element, '<b>' + valueToSet + '</b>');


}

function extractTime(dateStr) {
	const date = new Date(dateStr);
	let hours = date.getHours().toString();
	let minutes = date.getMinutes().toString().padStart(2, '0');
	let seconds = date.getSeconds().toString().padStart(2, '0');

	let pm = "AM";
	if (localStorage.getItem('clock_format_12h') == 'true') {
		if (hours >= 12) {
			pm = "PM";
		}
		if (hours > 12) {
			hours = hours - 12;
		}
		if (hours == 0) {
			hours = 12;
			pm = "AM";
		}
		return `${hours}:${minutes}:${seconds} ${pm}`;
	}
	else {
		hours = hours.padStart(2, '0');
		return `${hours}:${minutes}:${seconds}`;
	}

}

function dataReplace(values, navOnly = false) {
	var clockButton = document.getElementById('clock');
	if (clockButton) {
		clockButton.textContent = extractTime(values.localTime);
	}

	var baseSelector;

	if (navOnly) {
		baseSelector = "nav.navbar [data-r2v='";
	} else {
		baseSelector = "[data-r2v='";
	}

	for (const property in values) {

		showCardDrawIcon(property, values);
		let $elements = $(baseSelector + property + "']");
		if (property == "zbRole") {
			if (values[property] == 1) {
				document.querySelectorAll('.zfs_coordinator').forEach(card => card.classList.add('selected'));
			} else if (values[property] == 2) {
				document.querySelectorAll('.zfs_router').forEach(card => card.classList.add('selected'));
			} else if (values[property] == 3) {
				document.querySelectorAll('.zfs_thread').forEach(card => card.classList.add('selected'));
			}
		}
		if (property == "espUpdAvail" && values[property] == 1) {
			toastConstructor("espUpdAvail");
		}
		if (property == "zbUpdAvail" && values[property] == 1) {
			toastConstructor("zbUpdAvail");
		}
		if (property == "zbFwSaved" && values[property] == 1) {
			$('td[data-r2v="zigbeeFwRev"]')
                .addClass('fst-italic text-danger')
                .tooltip({title: i18next.t('p.st.zbc.fwer'), placement: 'left'})
				.prepend(`
					<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="currentColor" d="M11 17h2v-6h-2zm1-8q.425 0 .713-.288T13 8t-.288-.712T12 7t-.712.288T11 8t.288.713T12 9m0 13q-2.075 0-3.9-.788t-3.175-2.137T2.788 15.9T2 12t.788-3.9t2.137-3.175T8.1 2.788T12 2t3.9.788t3.175 2.137T21.213 8.1T22 12t-.788 3.9t-2.137 3.175t-3.175 2.138T12 22m0-2q3.35 0 5.675-2.325T20 12t-2.325-5.675T12 4T6.325 6.325T4 12t2.325 5.675T12 20m0-8"/></svg>
				`);
		}
		if (property == "no_eth" && values[property] == 1) {
			$('#ethCfg').hide();
		}

		$elements.map(function () {
			const elemType = $(this).prop('nodeName').toLowerCase();
			let valueToSet = values[property];

			switch (property) {
				case "connectedSocketStatus": //clients
					if (valueToSet) {
						valueToSet = i18next.t('p.st.zbc.sccy', { count: valueToSet });
					}
					else {
						valueToSet = i18next.t('p.st.zbc.sccn');
					}
					break;
				case "espNvsSize":
					updateProgressBar("prgNvs", values.espNvsUsed, 0, valueToSet)
					break;
				case "espFsSize":
					updateProgressBar("prgFs", values.espFsUsed, 0, valueToSet)
					break;
				case "deviceTemp":
					updateProgressBar("prgTemp", valueToSet, 15, 85)
					break;
				case "1wTemp":
					$("#1wBar").removeAttr('hidden');
					updateProgressBar("prgTemp1w", valueToSet, 0, 100)
					break;
				case "wifiRssi":
					updateProgressBar("prgRssi", valueToSet, -105, 0)
					valueToSet = valueToSet + " " + "dBm";
					break;
				case "connectedSocket": // socket time
					valueToSet = getReadableTime(values.uptime - valueToSet);
					break;
				case "uptime": 			// device uptime
					valueToSet = getReadableTime(valueToSet);
					break;
				case "resetCode":
					valueToSet = i18next.t("p.st.dic.rr." + valueToSet);
					break;
				case "ethSpd":
					if (valueToSet != "noConn") {
						valueToSet = valueToSet + " " + "Mbps";
					}
					break;
				case "espFlashType":
					updateValues[property] = values[property];
					switch (valueToSet) {
						case 1:
							valueToSet = i18next.t('p.st.dic.efti');
							break;
						case 2:
							valueToSet = i18next.t('p.st.dic.efte');
							break;
					}
					break;
				case "operationalMode":
					updateValues[property] = values[property];
					switch (valueToSet) {
						case 0:
							valueToSet = i18next.t('p.st.zbc.opn');
							break;
						case 1:
							valueToSet = i18next.t('p.st.zbc.opu');
							break;
					}
					break;
				case "zbRole":
					updateValues[property] = values[property];
					switch (valueToSet) {
						case 1:
							valueToSet = i18next.t('p.st.zr.c');
							break;
						case 2:
							valueToSet = i18next.t('p.st.zr.r');
							break;
						case 2:
							valueToSet = i18next.t('p.st.zr.t');
							break;
						default:
							break;
					}
					break;
				case "ethDhcp":
				case "wifiDhcp":
					if (valueToSet) {
						valueToSet = i18next.t('c.en');
					}
					else {
						valueToSet = i18next.t('c.dis');
					}
					break;

				case "ethConn":
				case "wifiConn":
				case "mqConnect":
				case "wgConnect":
					if (valueToSet) {
						valueToSet = i18next.t('c.conn');
					}
					else {
						valueToSet = i18next.t('c.disconn');
					}

					break;

				case "wifiMode":
					switch (valueToSet) {
						case 0: // Error
							valueToSet = i18next.t('c.err');
							break;
						case 1:
							valueToSet = i18next.t('p.st.wc.mcl');
							break;
						case 2:
							valueToSet = i18next.t('p.st.wc.map');
							break;
					}
					break;

				case "wifiConn": //rename to wifiStatus
					switch (valueToSet) {
						case 0: // Error
							valueToSet = i18next.t('c.err');
							break;
						case 1: // Connecting / Not Started
							valueToSet = i18next.t('c.connecting');
							break;
						case 2: // Connected / Started
							valueToSet = i18next.t('c.conn');
							break;
					}
					break;

				case "wgInit":
				case "hnInit":
					if (valueToSet) {
						valueToSet = i18next.t('c.init');
					}
					else {
						valueToSet = i18next.t('c.err');
					}
					break;
			}

			if (valueToSet == "noConn") {
				valueToSet = i18next.t('c.nc');
			}

			switch (elemType) {
				case "input":
				case "select":
				case "textarea":
					const type = $(this).prop('type').toLowerCase();
					if (elemType == "input" && (type == "checkbox" || type == "radio")) {
						$(this).prop(chck, values[property]);
					} else {
						$(this).val(values[property]);
					}
					break;
				case "option":
					$(this).prop("selected", true);
					break;
				default:
					$(this).text(valueToSet);
					break;
			}
		});
	}
}

function tglPassView(button) {
	var passwordInput = button.previousElementSibling;
	var svgUseElement = button.querySelector('svg use');
	if (passwordInput.type === "password") {
		passwordInput.type = "text";
		svgUseElement.setAttribute('xlink:href', 'icons.svg#eye-slash-fill');
	} else {
		passwordInput.type = "password";
		svgUseElement.setAttribute('xlink:href', 'icons.svg#eye-fill');
	}
}

function showPreloader(state) {
	if (state) {
		$("#xzgPreloader").removeClass(classHide);
	} else {
		$("#xzgPreloader").addClass(classHide);
	}
}

function toastConstructor(params, text) {
	$("#toastButtons").html("");
	$("#toastHeaderText").text("");
	$("#toastBody").text("");
	switch (params) {
		case "espUpdAvail":
			$("#toastHeaderText").text(i18next.t("ts.esp.upd.tt"));
			$("#toastBody").text("");
			$('<button>', {
				type: "button",
				"class": "btn btn-warning",
				text: i18next.t("c.now"),
				click: function () {
					$('.toast').toast('hide');
					modalConstructor("fetchGitReleases");
				}
			}).appendTo("#toastButtons");
			$('<button>', {
				type: "button",
				"class": "btn btn-outline-success",
				text: i18next.t("c.ltr"),
				click: function () {
					$('.toast').toast('hide');

				}
			}).appendTo("#toastButtons");
			break;
		case "zbUpdAvail":
			$("#toastHeaderText").text(i18next.t("ts.zb.upd.tt"));
			$("#toastBody").text(i18next.t("ts.zb.upd.msg"));
			$('<button>', {
				type: "button",
				"class": "btn btn-warning",
				text: i18next.t("c.now"),
				click: function () {
					$('.toast').toast('hide');
					modalConstructor("flashZB");
				}
			}).appendTo("#toastButtons");
			$('<button>', {
				type: "button",
				"class": "btn btn-outline-success",
				text: i18next.t("c.ltr"),
				click: function () {
					$('.toast').toast('hide');

				}
			}).appendTo("#toastButtons");
			break;
		case "espBetaFb":
			$("#toastHeaderText").text(i18next.t("ts.esp.beta.tt"));
			$("#toastBody").text(i18next.t("ts.esp.beta.msg"));
			$('<button>', {
				type: "button",
				"class": "btn btn-warning",
				text: i18next.t("ts.esp.beta.cnt"),
				click: function () {
					var url = "https://t.me/xzg_fw";
					window.open(url, '_blank');
				}
			}).appendTo("#toastButtons");
			$('<button>', {
				type: "button",
				"class": "btn btn-outline-primary",
				text: i18next.t("c.cl"),
				click: function () {
					$('.toast').toast('hide');
					localStorage.setItem('beta_feedback', 1);
				}
			}).appendTo("#toastButtons");
			break;
		case "anyNetEnbl":
			$("#toastHeaderText").text(i18next.t("ts.esp.ane.tt"));
			$("#toastBody").text(i18next.t("ts.esp.ane.msg"));
			$('<button>', {
				type: "button",
				"class": "btn btn-outline-primary",
				text: i18next.t("c.cl"),
				click: function () {
					$('.toast').toast('hide');
				}
			}).appendTo("#toastButtons");
			break;
		case "noZbFw":
			$("#toastHeaderText").text(i18next.t("ts.zb.nzfa.tt"));
			$("#toastBody").text(text);
			$('<button>', {
				type: "button",
				"class": "btn btn-outline-primary",
				text: i18next.t("c.cl"),
				click: function () {
					$('.toast').toast('hide');
				}
			}).appendTo("#toastButtons");
			setTimeout(function () {
				$('.toast').toast('hide');
			}, 10000);
			break;
		default:
			break;
	}
	$('.toast').toast('show');
}


function closeModal() {
	$("#modal").modal("hide");
}

function restartWait(params) {
	espRestarting = true;
	setTimeout(function () {
		modalConstructor("restartWait", params);
	}, 1000);
}

let espRestarting = false;
let espExpectedVer = null; // version an ESP update should come back with, if known

// "code|detail" from the firmware -> translated text plus the detail
function fwErrorText(prefix, data) {
	const i = data.indexOf("|");
	const code = i < 0 ? data : data.slice(0, i), detail = i < 0 ? "" : data.slice(i + 1);
	const key = prefix + code;
	return (i18next.exists(key) ? i18next.t(key) : code) + (detail ? " (" + detail + ")" : "");
}

function extractVersionFromReleaseTag(url) {
	const regex = /\/releases\/download\/V?([\d.]+)\//;
	const match = url.match(regex);
	if (match) {
		return match[1];
	} else {
		return null;
	}
}

function espFlashGitWait(params) {
	setTimeout(function () {
		if (typeof params !== 'undefined' && params !== null && typeof params.link !== 'undefined') {
			espExpectedVer = params.ver || extractVersionFromReleaseTag(params.link);
			$.get(apiLink + api.actions.API_CMD + "&cmd=" + api.commands.CMD_ESP_UPD_URL + "&url=" + params.link, function (data) { });
			$('#bar').html(i18next.t('md.esp.fu.vgds', { ver: espExpectedVer }));
		}
		else {
			$.get(apiLink + api.actions.API_CMD + "&cmd=" + api.commands.CMD_ESP_UPD_URL, function (data) { });
			$('#bar').html(i18next.t('md.esp.fu.lgds'));
		}
	}, 500);
}

let retryCount = 0;
const maxRetries = 30;
var sourceEvents;

function connectEvents() {
	if (window.location.pathname.startsWith('/login')) {
		return;
	}

	if (retryCount >= maxRetries && !espRestarting) {
		alert(i18next.t('c.cerp'));
		return;
	}

	sourceEvents = new EventSource('/events', { withCredentials: false, timeout: 200 });
	sourceEvents.addEventListener('open', function (e) {
		retryCount = 0;
	}, false);

	sourceEvents.addEventListener('error', function (e) {
		if (e.target.readyState != EventSource.OPEN) {
			retryCount++;
			setTimeout(function () {
				sourceEvents.close();
				connectEvents();//callback);
			}, retryCount < 10 ? 100 : 1000);
		}
	}, false);

	sourceEvents.addEventListener('root_update', function (e) {
		if (e.data != "finish") {
			Object.assign(updateValues, JSON.parse(e.data));
		} else {
			var navOnly = window.location.pathname != "/";
			dataReplace(updateValues, navOnly);
			updateTooltips();
		}
	});

	sourceEvents.addEventListener('zb.dw', function (e) {
		$('#zbFlshPgsTxt').html(i18next.t('md.esp.fu.dwnl', { per: e.data }));
		$("#zbFlshPrgs").css("width", e.data + '%');
	}, false);

	sourceEvents.addEventListener('zb.fp', function (e) {
		$('#zbFlshPgsTxt').html(i18next.t('md.esp.fu.flsh', { per: e.data }));
		$("#zbFlshPrgs").css("width", e.data + '%');
	}, false);

	sourceEvents.addEventListener('zb.nv', function (e) {
		let currentContent = $("#console").val();
		let newContent = currentContent + "\n" + e.data;
		const $console = $("#console");
		$console.val(newContent);
		$console.scrollTop($console[0].scrollHeight)
	}, false);

	sourceEvents.addEventListener('zb.fi', function (e) {
		let data = e.data.replaceAll("`", "<br>");

		if (e.data == "startDownload") {
			$("#zbFlshPrgs").removeClass("progress-bar-animated");
			data = i18next.t('md.zg.fu.st');
		}

		if (e.data == "startFlash") {
			data = i18next.t('md.zg.fu.stf');
		}

		if (e.data == "finishFlash") {
			data = i18next.t('md.zg.fu.fn');
			$(".progress").addClass(classHide);
			$(modalBody).css("color", "green");
			setTimeout(() => {
				$(modalBtns).html("");
				modalAddClose();

			}, 1000);
		}

		$("#zbFlshPgsTxt").html(data);

	}, false);

	sourceEvents.addEventListener('zb.fe', function (e) {
		$(modalBtns).html("");
		$(".progress").addClass(classHide);
		$(modalBody).text(fwErrorText('md.zg.fu.e.', e.data)).css("color", "red");
		modalAddClose();
	}, false);


	sourceEvents.addEventListener('esp.fp', function (e) {
		$('#prg').css('width', e.data + '%');
		$('#bar').html(i18next.t('md.esp.fu.prgs', { per: e.data }));
		$("#prg").removeClass("progress-bar-animated");
	}, false);

	sourceEvents.addEventListener('esp.fi', function (e) {
		if (e.data == "restart") {
			$('#bar').html(i18next.t('md.esp.fu.ucr')).css("color", "green");
			restartWait({ ver: espExpectedVer });
		}
	}, false);

	sourceEvents.addEventListener('esp.fe', function (e) {
		$(modalBtns).html("");
		$(".progress").addClass(classHide);
		$('#bar').text(fwErrorText('md.esp.fu.e.', e.data)).css("color", "red");
		modalAddClose();
	}, false);
}

function fileFromUrl(url) {
	const urlParts = url.split('/');
	if (urlParts.length > 1) {
		return urlParts[urlParts.length - 1];
	}
	return null;
}

function modalAddSpiner() {
	$('<div>', {
		"role": "status",
		"class": "spinner-border spinner-color",
		append: $("<span>", {
			"class": classHide
		})
	}).appendTo(modalBtns);
}

function reconnectEvents() {
	if (sourceEvents) {
		sourceEvents.close();
		setTimeout(function () {
			connectEvents();
		}, 100);
	} else {
		connectEvents();
	}
}

// Check if clients are connected and configure corresponding modal
// modal gets created in HTML 
// link: firmware URL, or a FormData with an uploaded file (Tools page, no modal open yet)
function startZbFlash(link, fwMode) {
	if (link instanceof FormData) {
		$(".modal-title").text(i18next.t('md.zb.ot')).css("color", "red");
		$(".modal-body").empty().css("color", "");
		$(".modal-footer").html("");
		$("#modal").modal("show");
	}
	$.get(apiLink + api.actions.API_CMD + "&cmd=" + api.commands.CMD_CLIENT_CHECK, function (connectedClients) {
		if(connectedClients != 0) {
			configureClientErrorModal();
		}
		else {
			configureZigBeeFlashModal(link, fwMode);
		}
	});
}

function configureClientErrorModal() {
	$(modalBtns).html("");
	$(modalBody).html("");
	
	$("<div>", {
			text: i18next.t("md.zb.ccn"),
			class: "my-1 text-sm-center text-danger"
	}).appendTo(modalBody);

	modalAddClose();
}

function configureZigBeeFlashModal(link, fwMode) {
	$.get(apiLink + api.actions.API_CMD + "&cmd=" + api.commands.CMD_DNS_CHECK, function (data) {
		reconnectEvents();

		$(modalBtns).html("");
		$(modalBody).html("");

		$("<div>", {
			text: i18next.t("md.esp.fu.wm"),
			class: "my-1 text-sm-center text-danger"
		}).appendTo(modalBody);

		const upload = link instanceof FormData;
		let fileName = upload ? link.get("update_zb").name : fileFromUrl(link);
		$("<div>", {
			text: fileName,
			class: "my-1 text-sm-center"
		}).appendTo(modalBody);

		modalAddCancel();
		let flashButton = $('<button>', {
			type: "button",
			"class": "btn btn-warning",
			text: i18next.t('c.sure'),
			title: i18next.t("md.esp.fu.wm"),
			disabled: true,
			click: function () {
				if (upload) {
					$.ajax({
						url: "/updateZB?fwMode=" + fwMode,
						type: "POST",
						data: link,
						contentType: false,
						processData: false,
						xhr: function () {
							const xhr = new window.XMLHttpRequest();
							xhr.upload.onprogress = function (e) {
								if (!e.lengthComputable) return;
								const per = Math.round(e.loaded / e.total * 100);
								$('#zbFlshPgsTxt').text(i18next.t('md.zg.fu.up', { per: per }));
								$("#zbFlshPrgs").removeClass("progress-bar-animated").css("width", per + '%');
							};
							return xhr;
						}
					});
				} else {
					$.get(apiLink + api.actions.API_CMD + "&cmd=" + api.commands.CMD_ZB_FLASH + "&url=" + link + "&fwMode=" + fwMode);
				}
				$(modalBtns).html("");
				modalAddSpiner();
				$(modalBody).html("");
				$("<div>", {
					id: "zbFlshPgsTxt",
					text: i18next.t("md.esp.fu.wdm"),
					class: "mb-2 text-sm-center"
				}).appendTo(modalBody);
				$("<div>", {
					"class": "progress",
					append: $("<div>", {
						"class": "progress-bar progress-bar-striped progress-bar-animated",
						id: "zbFlshPrgs",
						style: "width: 100%; background-color: var(--link-color);"
					})
				}).appendTo(modalBody);
			}
		}).appendTo(modalBtns);

		let checkSourceEventsInterval = setInterval(function () {
			if (sourceEvents) {
				flashButton.prop('disabled', false);
			} else {
				flashButton.prop('disabled', true);
			}
		}, 100);

		$(modal).on('hidden.bs.modal', function () {
			clearInterval(checkSourceEventsInterval);
		});
	});
}

function modalAddClose() {
	$('<button>', {
		type: "button",
		"class": "btn btn-primary",
		text: i18next.t('c.cl'),
		click: function () {
			closeModal();
		}
	}).appendTo(modalBtns);
}

function modalAddCancel() {
	$('<button>', {
		type: "button",
		"class": "btn btn-primary",
		text: i18next.t('c.cancel'),
		click: function () {
			closeModal();
		}
	}).appendTo(modalBtns);
}

function updateProgressBar(id, current, min, max) {
	var progressBar = document.getElementById(id);
	var width = ((current - min) / (max - min)) * 100;
	progressBar.style.width = width + '%';

	var cssVarColorOk = getComputedStyle(document.documentElement)
		.getPropertyValue('--bs-success').trim();
	var cssVarColorWarn = getComputedStyle(document.documentElement)
		.getPropertyValue('--bs-warning').trim();
	var cssVarColorErr = getComputedStyle(document.documentElement)
		.getPropertyValue('--bs-danger').trim();

	var invert = false;
	if (id == "prgRssi") {
		invert = true;
	}

	if ((invert && width > 65) || (!invert && width < 50)) {
		progressBar.style.backgroundColor = cssVarColorOk;
	} else if ((invert && width > 30) || (!invert && width < 80)) {
		progressBar.style.backgroundColor = cssVarColorWarn;
	} else {
		progressBar.style.backgroundColor = cssVarColorErr;
	}
}


function findAllVersionsSorted(data, chip) {
	const categories = ['router', 'coordinator', 'thread'];
	const result = {};

	const chipMap = { "CC2652P2_launchpad": "CC2652P2_launchpad", "CC2652P2_other": "CC2652P2_other", "CC2652P7": "CC2652P7", "CC2652RB": "CC2652RB" };
	let deviceName = chipMap[chip];
	if (!deviceName) {
		//throw new Error("Unsupported chip type or deviceName not set.");
		console.error("error with ZB chip detect");
		deviceName = chip;
	}

	categories.forEach(category => {
		if (data[category]) {
			Object.keys(data[category]).forEach(subCategory => {
				if (subCategory.startsWith(deviceName)) {
					Object.keys(data[category][subCategory]).forEach(file => {
						const fileInfo = data[category][subCategory][file];
						if (!result[category]) {
							result[category] = [];
						}
						result[category].push({
							file: file,
							ver: fileInfo.ver,
							link: fileInfo.link,
							notes: fileInfo.notes,
							baud: fileInfo.baud
						});
					});
				}
			});
		}
	});

	for (const category in result) {
		result[category].sort((a, b) => b.ver - a.ver);
	}

	return result;
}

function getCcModeFromIndex(index) {
	const deviceTypeToFwMap = {
		1: "coordinator",
		2: "router",
		3: "thread"
	};
	return deviceTypeToFwMap[index];
}

// Function definition outside the switch-case
// creates the Webinterface block on System -> Firmware -> Zigbee -> Show available...
function createReleaseBlock(file, deviceType) {
	deviceType = getCcModeFromIndex(deviceType);

	let deviceName;
	let deviceIcon;
	let buttonClass;

	if (deviceType == "coordinator") {
		deviceName = i18next.t('md.zb.dtc');
		buttonClass = "btn btn-outline-danger";
		deviceIcon = "📡";
	} else if (deviceType == "router") {
		deviceName = i18next.t('md.zb.dtr');
		buttonClass = "btn btn-outline-success";
		deviceIcon = "🛰️";
	} else if (deviceType == "thread") {
		deviceName = i18next.t('md.zb.dtt');
		buttonClass = "btn btn-outline-primary";
		deviceIcon = "🚀";
	}

	const uniqueId = 'release-' + Math.random().toString(36).substr(2, 9);

	const releaseBlock = $("<div>", { "class": "release-block", "style": "margin-bottom: 20px;" });
	const headerAndButtonContainer = $('<div>', { "class": "d-flex justify-content-between align-items-start" }).appendTo(releaseBlock);

	const emojiBlock = $('<span>', { "text": deviceIcon }).css('margin-right', '5px').appendTo(headerAndButtonContainer);
	const header = $("<h5>", { "id": uniqueId + '-header', "class": "mb-0", "text": file.ver, "style": "cursor: pointer;" }).appendTo(headerAndButtonContainer);

	setTitleAndActivateTooltip(emojiBlock[0], deviceName);
	setTitleAndActivateTooltip(header[0], i18next.t('md.zb.cte'));

	const buttonContainer = $('<div>', { "class": "d-flex align-items-start" }).appendTo(headerAndButtonContainer);
	const button = $('<a>', {
		"class": buttonClass,
		"click": function () {
			startZbFlash(file.link + "?b=" + file.baud, deviceType);
			let tooltipInstance = bootstrap.Tooltip.getInstance(this);
			if (tooltipInstance) {
				tooltipInstance.hide();
			}
		},
		"data-bs-toggle": "tooltip",
		"title": file.link,
		"text": i18next.t('c.inst'),
		"role": "button"
	}).css("white-space", "nowrap").appendTo(buttonContainer);

	setTitleAndActivateTooltip(button[0], file.link);

	let descriptionDiv;

	if (file.notes.endsWith('.md')) {
		$.get(file.notes, function (data) {
			descriptionDiv = $("<div>", { "id": uniqueId + '-description', "class": "mt-2 release-description", "html": marked.parse(data), "style": "display: none;" }).appendTo(releaseBlock);
			$("<hr>").appendTo(releaseBlock);
		});
	} else {
		descriptionDiv = $("<div>", { "id": uniqueId + '-description', "class": "mt-2 release-description", "html": marked.parse(file.notes), "style": "display: none;" }).appendTo(releaseBlock);
		$("<hr>").appendTo(releaseBlock);
	}

	$(document).on("click", `#${uniqueId}-header`, function () {
		$(`#${uniqueId}-description`).toggle();
	});

	return releaseBlock;
}


function modalConstructor(type, params) {
	const headerText = ".modal-title";
	const modalBody = ".modal-body";
	const modalBtns = ".modal-footer";

	$(headerText).text("").css("color", "");
	$(modalBody).empty().css({ color: "", maxHeight: "400px", overflowY: "auto" });
	$(modalBtns).html("");
	switch (type) {
		case "flashESP":
			$.get(apiLink + api.actions.API_CMD + "&cmd=" + api.commands.CMD_DNS_CHECK);
			$(headerText).text(i18next.t('md.esp.fu.tt')).css("color", "red");
			let action = 0;
			if (params instanceof FormData) {
				action = 1
				$(modalBody).html(i18next.t("md.esp.fu.lfm"));
			}
			else if (params && 'link' in params && typeof params.link === 'string' && /^https?:\/\/.*/.test(params.link)) {
				action = 2;
				$(modalBody).html(i18next.t("md.esp.fu.gvm", { ver: params.ver }));
			} else {
				action = 3
				$(modalBody).html(i18next.t("md.esp.fu.glm"));
			}
			$("<div>", {
				text: i18next.t("md.esp.fu.wm"),
				class: "my-1 text-sm-center text-danger"
			}).appendTo(modalBody);

			modalAddCancel();
			$('<button>', {
				type: "button",
				"class": "btn btn-warning",
				text: i18next.t('c.inst'),
				title: i18next.t("md.esp.fu.wm"),
				click: function () {
					$(modalBtns).html("");
					modalAddSpiner();
					$(modalBody).html("");
					$("<div>", {
						id: "bar",
						text: i18next.t("md.esp.fu.wdm"),
						class: "mb-2 text-sm-center"
					}).appendTo(modalBody);
					$("<div>", {
						class: "progress",
						append: $("<div>", {
							"class": "progress-bar progress-bar-striped progress-bar-animated",
							id: "prg",
							style: "width: 100%; background-color: var(--link-color);"
						})
					}).appendTo(modalBody);
					espExpectedVer = action == 2 ? params.ver : null;
					if (action == 1) {
						$.ajax({
							url: "/update",
							type: "POST",
							data: params,
							contentType: false,
							processData: false,
							xhr: function () {
								return new window.XMLHttpRequest();
							}
						});
					}
					else if (action == 2) {
						espFlashGitWait(params);
					} else if (action == 3) {
						espFlashGitWait();
					}
				}
			}).appendTo(modalBtns);
			break;
		case "fetchGitReleases":
			$(headerText).text(i18next.t('md.esp.fu.tt'));
			$(modalBody).html(i18next.t('md.esp.fu.fri'));
			modalAddSpiner();

			Promise.all([fetchReleaseData(), $.get(apiLink + api.actions.API_GET_PARAM + "&param=espVer")]).then(([releases, installed]) => {
				modalConstructor("espGitVersions", { releases, installed })
			}).catch(t => {
				$(modalBody).html(i18next.t('md.zb.efr')).css("color", "red");
				$(modalBtns).html("");
				modalAddClose();
				console.error("Failed to fetch release data:", t)
			})
			break;
		case "flashZBM":
			$(headerText).text(i18next.t('md.zb.ot')).css("color", "red");
			break;

		case "flashZB":
			$(headerText).text(i18next.t('md.zb.ot')).css("color", "red");

			$(modalBody).html(i18next.t('md.zb.rfm'));
			modalAddSpiner();

			$.get(zbFwInfoUrl).then(data => {
				const json = JSON.parse(data);
				return $.get(apiLink + api.actions.API_GET_PARAM + "&param=zbHwVer").then(chip => {
					return findAllVersionsSorted(json, chip);
				});
			}).then(fw => {
				$(modalBody).html("");
				$(modalBtns).html("");
				modalAddClose();

				if (fw.coordinator && fw.coordinator.length > 0) {
					fw.coordinator.forEach(file => createReleaseBlock(file, 1).appendTo(".modal-body"));
				} else {
					$("<div>", { "text": i18next.t('md.zb.ncf'), "class": "alert alert-warning" }).appendTo(".modal-body");
				}

				if (fw.router && fw.router.length > 0) {
					fw.router.forEach(file => createReleaseBlock(file, 2).appendTo(".modal-body"));
				} else {
					$("<div>", { "text": i18next.t('md.zb.nrf'), "class": "alert alert-warning" }).appendTo(".modal-body");
				}

				unifiedHint().appendTo(".modal-body");

			}).fail(error => {
				$(modalBody).html(i18next.t('md.zb.efr')).css("color", "red");
				$(modalBtns).html("");
				modalAddClose();
				console.error(error);
			});

			break;
		case "unifiedInfo":
			$(headerText).text(i18next.t('md.zb.dtt'));
			unifiedHint().appendTo(modalBody);
			modalAddClose();
			break;
		case "factoryResetWarning":
			$(headerText).text(i18next.t('md.esp.fr.tt')).css("color", "red");
			$(modalBody).text(i18next.t('md.esp.fr.msg')).css("color", "red");
			modalAddCancel();
			$('<button>', {
				type: "button",
				"class": "btn btn-danger",
				text: i18next.t('c.sure'),
				click: function () {
					$.get(apiLink + api.actions.API_CMD + "&cmd=" + api.commands.CMD_ESP_FAC_RES + "&conf=1", function () {
					});
					modalConstructor("restartWait");
				}
			}).appendTo(modalBtns);
			break;
		case "espGitVersions":
			$(headerText).text(i18next.t('md.esp.fu.gvt'));
			params.releases.forEach(release => {
				const releaseBlock = $("<div>", { "class": "release-block", "style": "margin-bottom: 20px;" });
				const headerAndButtonContainer = $('<div>', {
					"class": "d-flex justify-content-between align-items-start"
				}).appendTo(releaseBlock);
				$("<h5>", {
					"class": "mb-0",
					"text": release.tag_name
				}).appendTo(headerAndButtonContainer);

				const buttonContainer = $('<div>', {
					"class": "d-flex align-items-start"
				}).appendTo(headerAndButtonContainer);

				const cmp = verCmp(release.tag_name, params.installed);
				if (cmp !== null) {
					$("<span>", {
						"class": "badge ms-2 " + (cmp > 0 ? "bg-warning text-dark" : cmp == 0 ? "bg-success" : "bg-secondary"),
						"text": i18next.t(cmp > 0 ? 'md.esp.fu.bn' : cmp == 0 ? 'md.esp.fu.bi' : 'md.esp.fu.bo')
					}).appendTo(headerAndButtonContainer.children("h5"));
				}
				const downloadLink = otaAssetUrl(release);
				if (downloadLink) {
					$('<a>', {
						"class": "btn " + (cmp === null || cmp > 0 ? "btn-warning" : "btn-outline-warning"),
						click: function () {
							modalConstructor("flashESP", { link: downloadLink, ver: release.tag_name });
						},
						"text": i18next.t(cmp === null ? 'c.inst' : cmp > 0 ? 'md.esp.fu.au' : cmp == 0 ? 'md.esp.fu.ri' : 'md.esp.fu.dg'),
						"role": "button"
					}).css("white-space", "nowrap")
						.appendTo(buttonContainer);
				}
				const releaseDescriptionHtml = marked.parse(release.body);
				$("<div>", {
					"class": "mt-2 release-description",
					"html": releaseDescriptionHtml
				}).appendTo(releaseBlock);
				$("<hr>").appendTo(releaseBlock);
				releaseBlock.appendTo(".modal-body");
			});
			modalAddClose();
			break;
		case "restartWait":
			espRestarting = true; // the SSE stream drops during the restart, that is expected
			$(headerText).text(i18next.t('md.esp.rst.tt'));
			const expected = params && params.ver ? String(params.ver).replace(/^V/, "") : null;
			$(modalBody).html(expected ? i18next.t('md.esp.rst.wv', { ver: expected }) : i18next.t('md.esp.rst.msg'));
			$('<div>', {
				"role": "status",
				"class": "spinner-border spinner-color",
				append: $("<span>", {
					"class": classHide
				})
			}).appendTo(modalBtns);
			const waitStart = Date.now();
			let wentDown = false;
			const finish = function (ok, text) {
				clearInterval(waitTmr);
				espRestarting = false;
				if (ok) {
					closeModal();
					window.location = "/";
					return;
				}
				$(modalBtns).html("");
				$(modalBody).text(text).css("color", "red");
				modalAddClose();
			};
			var waitTmr = setInterval(function () {
				if (Date.now() - waitStart > 180000) {
					finish(false, i18next.t('md.esp.rst.nrps'));
					return;
				}
				$.ajax({
					url: apiLink + api.actions.API_GET_PARAM + "&param=espVer",
					method: "GET",
					cache: false,
					timeout: 3000,
					success: function (ver) {
						const running = String(ver).replace(/^V/, "");
						if (expected && running === expected) finish(true);
						else if (expected && wentDown) finish(false, i18next.t('md.esp.rst.nap', { ver: running }));
						else if (!expected && (wentDown || Date.now() - waitStart > 10000)) finish(true);
					},
					error: function () {
						wentDown = true;
					}
				});
			}, 3000);
			break;
		case "saveOk":
			$.get(apiLink + api.actions.API_GET_PARAM + "&param=wifiEnable", function (wifiEnable) {
				if (window.location.pathname == "/network" & wifiEnable) {
					$(headerText).text(i18next.t('md.esp.ws.tt'));
					$(modalBody).text(i18next.t('md.esp.ws.msg'));
					$('<div>', {
						"role": "status",
						"class": "spinner-border spinner-color",
						append: $("<span>", {
							"class": classHide
						})
					}).appendTo(modalBtns);
					let counter = 0;
					var getWifiIp = setInterval(function (params) {
						if (counter <= 15) {
							$.get(apiLink + api.actions.API_WIFICONNECTSTAT, function (data) {
								if (data.connected) {
									espReboot();
									clearInterval(getWifiIp);
									setTimeout(() => {//5sec for reboot
										$(".modal-body").html(`<span style="color: green">${i18next.t('c.conn')}!</span><br>${i18next.t('md.esp.ws.nip', { ip: data.ip })}`);
										$(modalBtns).html("");
										$('<button>', {
											type: "button",
											"class": "btn btn-success",
											text: i18next.t('md.esp.ws.btn') + " " + data.ip,
											click: function () {
												window.location = "http://" + data.ip + "/";
											}
										}).appendTo(modalBtns);
									}, 3000);
								} else {
									counter++;
								}
							});
						} else {
							clearInterval(getWifiIp);
							$(modalBody).text(i18next.t('md.esp.ws.err')).css("color", "red");
							$(modalBtns).html("");
							$('<button>', {
								type: "button",
								"class": "btn btn-success",
								text: i18next.t('c.cl'),
								click: function () {
									closeModal();
								}
							}).appendTo(modalBtns);
						}
					}, 1000);
				} else {
					let body = i18next.t('md.ss.msg');
					$(headerText).text(i18next.t('md.ss.tt'));
					body += i18next.t('md.ss.rr');
					$('<button>', {
						type: "button",
						"class": "btn btn-warning",
						text: i18next.t('md.ss.rl'),
						click: function () {
							closeModal();
						}
					}).appendTo(modalBtns);
					$('<button>', {
						type: "button",
						"class": "btn btn-primary",
						text: i18next.t('md.ss.rn'),
						click: function () {
							closeModal();
							espReboot();
							restartWait();
						}
					}).appendTo(modalBtns);
					//}
					$(modalBody).text(body);
				}
			});
			break;
		default:
			break;
	}
	$("#modal").modal("show");
}

function showWifiCreds() {
	$("#collapseWifiPass").collapse("show");
}
function getWifiList() {
	$("#collapseWifiPass").collapse("hide");
	$("#wifiScanPreloader").removeClass(classHide);
	$("#wifiScanButton").addClass(classHide);
	WifiEnbl(true);
	$.get(apiLink + api.actions.API_STARTWIFISCAN, function (data) { //visually-hidden wifiLoadSpinner
		const tmrUpdWifi = setInterval(function () {
			$.get(apiLink + api.actions.API_WIFISCANSTATUS, function (data) {
				if (!data.scanDone) return;
				if (!data.wifi) {
					alert(i18next.t('p.ne.wifi.nnf'));
				} else {
					if (data.wifi.length > 0) {
						data.wifi.forEach((elem) => {
							// SSIDs come from anyone in radio range: text only, never HTML
							let $row = $("<tr class='ssidSelector cursor-pointer'>").attr("data-ssid", elem.ssid).appendTo("#wifiTable");
							$("<td>").text(elem.ssid).appendTo($row);
							let encryptType = "";
							switch (elem.secure) {
								case 2:
									encryptType = "WPA"
									break;

								case 3:
									encryptType = "WPA2"
									break;

								case 4:
									encryptType = "WPA2"
									break;

								case 5:
									encryptType = "WEP"
									break;

								case 7:
									encryptType = "OPEN"
									break;

								case 8:
									encryptType = "AUTO"
									break;

								default:
									break;
							}
							$("<td>" + encryptType + "</td>").appendTo($row);

							$("<td>" + elem.channel + "</td>").appendTo($row);
							$("<td>" + elem.rssi + "</td>").appendTo($row);

						});
						$("#wifiScanPreloader").addClass(classHide);
						clearInterval(tmrUpdWifi);
						$(".ssidSelector").click(function (elem) {
							$("#wifiSsid").val($(elem.currentTarget).attr("data-ssid"));
							$("#wifiPass").val("");
							$("#collapseWifiPass").collapse("show");
						});
					} else {
						$("#wifiScanPreloader").addClass(classHide);
						$("#wifiScanButton").removeClass(classHide);
					}
				}
			});

		}, 2000);
	});
}

function isMobile() {
	return (((window.innerWidth <= 767)) && ('ontouchstart' in document.documentElement));
}

function EthEnbl(state) {
	state = !state;
	var dhcpEnabled = $("#ethDhcp").is(":checked");
	if (dhcpEnabled) {
		$("#ethDhcp").prop(disbl, state);
		$("#ethIp").prop(disbl, true);
		$("#ethMask").prop(disbl, true);
		$("#ethGate").prop(disbl, true);
		$("#ethDns1").prop(disbl, true);
		$("#ethDns2").prop(disbl, true);
	} else {
		$("#ethDhcp").prop(disbl, state);
		$("#ethIp").prop(disbl, state);
		$("#ethMask").prop(disbl, state);
		$("#ethGate").prop(disbl, state);
		$("#ethDns1").prop(disbl, state);
		$("#ethDns2").prop(disbl, state);
	}
}

function WifiEnbl(state) {
	$("#wifiEnbl").prop(chck, state);
	state = !state;
	var dhcpEnabled = $("#wifiDhcp").is(":checked");
	$("#wifiSsid").prop(disbl, state);
	$("#wifiPass").prop(disbl, state);
	$("#wifiMode").prop(disbl, state);
	$("#wifiPwr").prop(disbl, state);
	if (dhcpEnabled) {
		$("#wifiDhcp").prop(disbl, state);
		$("#wifiIp").prop(disbl, true);
		$("#wifiMask").prop(disbl, true);
		$("#wifiGate").prop(disbl, true);
		$("#wifiDns1").prop(disbl, true);
		$("#wifiDns2").prop(disbl, true);
	} else {
		$("#wifiDhcp").prop(disbl, state);
		$("#wifiIp").prop(disbl, state);
		$("#wifiMask").prop(disbl, state);
		$("#wifiGate").prop(disbl, state);
		$("#wifiDns1").prop(disbl, state);
		$("#wifiDns2").prop(disbl, state);
	}
}

function WifiDhcpDsbl(state) {
	$("#wifiIp").prop(disbl, state);
	$("#wifiMask").prop(disbl, state);
	$("#wifiGate").prop(disbl, state);
	$("#wifiDns1").prop(disbl, state);
	$("#wifiDns2").prop(disbl, state);
}

function EthDhcpDsbl(state) {
	$("#ethIp").prop(disbl, state);
	$("#ethMask").prop(disbl, state);
	$("#ethGate").prop(disbl, state);
	$("#ethDns1").prop(disbl, state);
	$("#ethDns2").prop(disbl, state);
}

function MqttInputDsbl(state) {
	$("#MqttServer").prop(disbl, state);
	$("#MqttPort").prop(disbl, state);
	$("#MqttUser").prop(disbl, state);
	$("#MqttPass").prop(disbl, state);
	$("#MqttTopic").prop(disbl, state);
	$("#MqttInterval").prop(disbl, state);
	$("#MqttDiscovery").prop(disbl, state);
	$("#mqttReconnect").prop(disbl, state);
}

function WgInputDsbl(state) {
	$("#wgLocalIP").prop(disbl, state);
	$("#wgLocalSubnet").prop(disbl, state);
	$("#wgLocalPort").prop(disbl, state);
	$("#wgLocalGateway").prop(disbl, state);
	$("#wgLocalPrivKey").prop(disbl, state);
	$("#wgEndAddr").prop(disbl, state);
	$("#wgEndPubKey").prop(disbl, state);
	$("#wgEndPort").prop(disbl, state);
	$("#wgAllowedIP").prop(disbl, state);
	$("#wgAllowedMask").prop(disbl, state);
	$("#wgMakeDefault").prop(disbl, state);
	$("#wgPreSharedKey").prop(disbl, state);
}

function HnInputDsbl(state) {
	$("#hnJoinCode").prop(disbl, state);
	$("#hnHostName").prop(disbl, state);
	$("#hnDashUrl").prop(disbl, state);
}

function SeqInputDsbl(state) {
	$("#webUser").prop(disbl, state);
	$("#webPass").prop(disbl, state);
	$('#div_show1').toggle(this.checked);
}

function SeqInputDsblFw(state) {
	$("#fwIp").prop(disbl, state);
	$('#div_show2').toggle(this.checked);
}

function readFile(event, file) {
	event.preventDefault();
	$("#config_file").val("Loading file: " + file);
	$.get(apiLink + api.actions.API_GET_FILE + "&filename=" + file, function (data) {
		$("#title").text(file);
		$("#filename").val(file);
		$("#config_file").val(data);
	});
}

function delFile(event, file) {
	event.preventDefault();
	$("#config_file").val("Deleted file: " + file);
	$.get(apiLink + api.actions.API_DEL_FILE + "&filename=" + file, function (data) { });
}

function logRefresh(ms) {
	var logUpd= setInterval(() => {
		$.get(apiLink + api.actions.API_GET_LOG, function (data) {
			if ($("#console").length) {
				$("#console").val(data);
			} else {
				clearInterval(logUpd);
			}
		});
	}, ms);
}

let languages = [
	{ value: "de", text: "🇩🇪 Deutsch" },
	{ value: "en", text: "🇬🇧 English" }
];

$(document).ready(() => {
	const $dropdown = $("#langSel");
	$dropdown.empty();

	languages.forEach(({ text, value }) => $dropdown.append(new Option(text, value)));

	const savedLang = localStorage.getItem("selected-lang");
	const browserLang = navigator.language ? navigator.language.substring(0, 2) : navigator.userLanguage;
	let preferredLang = [savedLang, browserLang].find(l => languages.some(lang => lang.value === l)) || 'en'; // saved language may have been removed

	$dropdown.val(preferredLang);
	$dropdown.on("change", function () {
		let selectedLang = $(this).val();
		localStorage.setItem("selected-lang", selectedLang);
		changeLanguage(selectedLang);
	});
});


function localize() {
	const elements = document.querySelectorAll('[data-i18n]');
	elements.forEach(element => {
		const keys = element.getAttribute('data-i18n').split(';');
		keys.forEach(key => {
			if (key.trim()) {
				if (key.includes('[')) {
					const parts = key.split('[');
					const attr = parts[1].slice(0, -1);
					element.setAttribute(attr, i18next.t(parts[0]));
				} else {
					const inputChild = element.querySelector('input');
					if (inputChild) {
						while (element.firstChild !== inputChild) {
							element.removeChild(element.firstChild);
						}
						const textNode = document.createTextNode(i18next.t(key));
						element.insertBefore(textNode, inputChild);
					} else {
						element.textContent = i18next.t(key);
					}
				}
			}
		});
	});
}


i18next
	.use(i18nextHttpBackend)
	.init({
		lng: 'en',
		fallbackLng: 'en',
		backend: {
			loadPath: '/lg/{{lng}}.json',
		},
	}, function (err, t) {

	});

function updateLocalizedContent() {
	localizeTitle(window.location.pathname);
	localize();
}


function changeLanguage(lng) {
	i18next.changeLanguage(lng, () => {
		updateLocalizedContent();
	});
}

function getURLParameter(sParam) {
	var sPageURL = window.location.search.substring(1);
	var sURLVariables = sPageURL.split('&');
	for (var i = 0; i < sURLVariables.length; i++) {
		var sParameterName = sURLVariables[i].split('=');
		if (sParameterName[0] == sParam) {
			return sParameterName[1];
		}
	}
}

function sub_esp(t) {
	const name = t.files.length ? t.files[0].name : "";
	$("#updButton").prop(disbl, !name);
	if (name) localStorage.setItem("beta_feedback", 0);
	document.getElementById("file-input").textContent = name || i18next.t("p.to.cf");
}

function sub_zb(t) {
	const name = t.files.length ? t.files[0].name : "";
	$("#updButton_zb").prop(disbl, !name);
	document.getElementById("file-input_zb").textContent = name || i18next.t("p.to.cf");
}

async function fetchReleaseData() {
	var t = await fetch("https://docs.codm.de/tools/releases.php");
	if (t.ok) return (await t.json()).filter(r => r.firmware === "Zigbee"); // releases.php also lists OpenThread (czc-unified) releases
	throw new Error("GitHub API request failed: " + t.statusText)
}

// OpenThread moved to the CZC Unified firmware, which needs a USB install (new partition layout)
function unifiedHint() {
	return $("<div>", { "class": "alert alert-info", "text": i18next.t('md.zb.uni') + " " })
		.append($("<a>", { href: docsUrl("zigbee/tutorials/czc-unified-usb-install/"), target: "_blank", text: i18next.t('md.zb.unl') }));
}

function docsUrl(path) {
	return "https://docs.codm.de/" + (i18next.language == "de" ? "" : "en/") + path;
}

// "V2.1.4" vs "2.1.3": >0 newer, 0 equal, <0 older, null if either is no plain x.y.z version (e.g. a dev build)
function verCmp(a, b) {
	const parse = v => (/^v?(\d+)\.(\d+)\.(\d+)$/i.exec(String(v || "").trim()) || []).slice(1).map(Number);
	const x = parse(a), y = parse(b);
	if (x.length < 3 || y.length < 3) return null;
	for (let i = 0; i < 3; i++) if (x[i] != y[i]) return x[i] - y[i];
	return 0;
}

function otaAssetUrl(release) {
	const asset = release.assets.find(a => a.name.endsWith(".ota.bin"));
	return asset ? asset.browser_download_url : null;
}

let fwInfo = null; // state of the firmware tab, re-rendered on language change

function loadFwInfo() {
	fwInfo = null;
	$.when(
		$.getJSON(apiLink + api.actions.API_GET_PARAM + "&param=root"),
		$.getJSON(apiLink + api.actions.API_GET_PARAM + "&param=all")
	).done((root, all) => {
		const r = root[0], sys = all[0]["system-config"];
		fwInfo = {
			esp: r.VERSION, chip: r.zigbeeHwRev, zbVer: r.zigbeeFwRev, zbRole: r.zbRole, zbUpd: r.zbUpdAvail,
			updHour: sys.updHour, updDays: sys.updDays, autoIns: sys.autoIns, latest: null, latestLink: null, latestFailed: false
		};
		renderFwInfo();
		fetchReleaseData().then(releases => {
			const latest = releases.find(otaAssetUrl);
			if (latest) {
				fwInfo.latest = latest.tag_name;
				fwInfo.latestLink = otaAssetUrl(latest);
			}
		}).catch(() => { fwInfo.latestFailed = true; }).finally(renderFwInfo);
	});
}

function renderFwInfo() {
	if (!fwInfo || !$("#espVerInst").length) return;
	const f = fwInfo, t = i18next.t.bind(i18next);
	const cmp = verCmp(f.latest, f.esp);
	const dev = verCmp(f.esp, f.esp) === null;

	$("#espVerInst").text(f.esp + (dev ? " (" + t("p.to.dev") + ")" : ""));
	$("#espVerLatest").text(f.latestFailed ? t("p.to.ltna") : (f.latest || "…"));
	$("#espVerState").prop("hidden", cmp === null)
		.attr("class", "badge " + (cmp > 0 ? "bg-warning text-dark" : "bg-success"))
		.text(t(cmp > 0 ? "p.to.ua" : "p.to.utd"));
	$("#upd_esp_git").prop("hidden", !f.latestLink || (cmp !== null && cmp <= 0))
		.text(t("p.to.upto", { ver: f.latest }));

	const days = f.updDays == "*" ? t("p.ge.u.d.ev").toLowerCase()
		: t("p.ge.u.d." + ["", "mn", "tu", "wd", "th", "fr", "sa", "su"][f.updDays]);
	$("#updAutoInfo").text(t("p.to.auto", { days: days, time: f.updHour, ai: t(f.autoIns ? "c.en" : "c.dis").toLowerCase() }));

	$("#fwDocLink").attr("href", docsUrl("zigbee/tutorials/firmware-update-webinterface/"));
	$("#zbChipName").text(f.chip ? " (" + f.chip.split("_")[0] + ")" : "");
	$("#zbVerInst").text(f.zbVer || "");
	$("#zbVerState").prop("hidden", !f.zbUpd);
	$("#zbModeName").text(t({ 1: "p.to.rm.c", 2: "p.to.rm.r", 3: "p.to.rm.t" }[f.zbRole] || "") || "");
}


function handleClicks() {

	$("a.nav-link").click(function (e) { //handle navigation
		e.preventDefault();
		const url = $(this).attr("href");
		if (url == "/logout") {
			window.location = "/logout";
			return;
		}
		loadPage(url);
		$(".offcanvas-body  a.active").removeClass("active");
		$(this).addClass("active");
	});

	$(document).on('submit', '#esp_upload_form', function (e) {
		e.preventDefault();
		var formData = new FormData(this);
		modalConstructor("flashESP", formData);
	});

	$(document).on('click', '#upd_esp_git', function () {
		modalConstructor("flashESP", { link: fwInfo.latestLink, ver: fwInfo.latest });
	});

	$(document).on('click', '#info_esp_git', function () {
		modalConstructor("fetchGitReleases");
	});

	$(document).on('submit', '#zb_upload_form', function (e) {
		e.preventDefault();
		startZbFlash(new FormData(this), $("#zbUploadMode").val());
	});

	$(document).on('click', '#upd_zb_git', function () {
		modalConstructor("flashZB");
	});

	var lastEscTime = 0;
	var doublePressInterval = 300;

	$(document).on('keydown', function (e) {
		if (e.keyCode === 27) { // 27 - Esc
			var currentTime = new Date().getTime();
			if (currentTime - lastEscTime < doublePressInterval) {
				closeModal();
				lastEscTime = 0;
			} else {
				lastEscTime = currentTime;
			}
		}
	});

	const clockButton = document.getElementById('clock');
	clockButton.addEventListener('click', function () {
		const currentFormat = localStorage.getItem('clock_format_12h');
		const is12HourFormat = currentFormat === 'true';
		localStorage.setItem('clock_format_12h', !is12HourFormat);
	});
}

function handleMsg() {
	if (getURLParameter("msg")) {
		let msg_txt = "";
		msg_id = parseInt(decodeURI(getURLParameter("msg")));
		switch (msg_id) {
			case 1:
				msg_txt = "p.lo.mnl";
				break;
			case 2:
				msg_txt = "p.lo.mwc";

				break;
			case 3:
				msg_txt = "p.lo.mlo";
				break;
		}
		document.getElementById("messageTxt").setAttribute("data-i18n", msg_txt);
	}
}

i18next.on("languageChanged", renderFwInfo);
